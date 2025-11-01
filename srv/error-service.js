const cds = require('@sap/cds');

async function uploadToObjectStore(key, data) {
    console.log(`Uploading ${key}...`);
    return key;
}

module.exports = cds.service.impl(async function() {
    const { Errors, RetryHistories } = this.entities;

    this.before('CREATE', Errors, async (req) => {
        const data = req.data || {};
        const payloadData = data.payload || data.errorBody || '';
        const preview = JSON.stringify(payloadData).substring(0, 5000);
        const key = `errors/${Date.now()}-${cds.utils.uuid()}.json`;
        
        await uploadToObjectStore(key, JSON.stringify({
            payload: data.payload || null,
            errorBody: data.errorBody || null
        }));

        req.data = {
            sourceSystem: data.sourceSystem || 'UNKNOWN',
            iflow: data.iflow || 'UNKNOWN',
            endpoint: data.endpoint || 'UNKNOWN',
            httpStatus: data.httpStatus || 0,
            errorType: data.errorType || 'GENERAL',
            errorCode: data.errorCode || null,
            shortMessage: data.shortMessage || '',
            fullStackTrace: data.fullStackTrace || null,
            payloadPreview: preview,
            payloadRef: key,
            retryCount: 0,
            maxRetries: 3,
            status: 'NEW',
            priority: data.priority || 'MEDIUM',
            createdBy: data.createdBy || 'system'
        };
    });

    this.on('retry', async (req) => {
        const { errorID } = req.data;
        console.log('Action retry chamada com errorID:', errorID);
        
        const errorRecord = await SELECT.one.from(Errors).where({ ID: errorID });
        if (!errorRecord) return req.error(404, 'Erro não encontrado');

        if (errorRecord.retryCount >= errorRecord.maxRetries) {
            return req.error(400, 'Número máximo de retries atingido');
        }

        await INSERT.into(RetryHistories).entries({
            errorEntry_ID: errorID,
            attemptNumber: errorRecord.retryCount + 1,
            notes: 'Retry iniciado via chamada direta ao CPI'
        });

        try {
            const payload = errorRecord.payloadPreview 
                ? JSON.parse(errorRecord.payloadPreview) 
                : {};

            // Monta a URL completa COM https://
            let path = errorRecord.endpoint;
            if (!path.startsWith('http')) {
                path = `https://d35c035dtrial.it-cpitrial05-rt.cfapps.us10-001.hana.ondemand.com${path}`;
            }

            console.log(`Retrying error ${errorID} to ${path}`);

            // Credenciais do CPI
            const username = 'sb-3e0c67ac-fe43-4c76-93b0-e4cfcc1a2d99!b527218|it-rt-d35c035dtrial!b26655';
            const password = 'f390d86f-6883-4045-a7cb-21e0b1871fd9$A7NRdhiEGI3bpmzpRkXjw9rI31AsaaMnSQAavoigYWg=';
            const authHeader = 'Basic ' + Buffer.from(`${username}:${password}`).toString('base64');

            // Faz a chamada HTTP direta
            const fetch = require('node-fetch');
            const response = await fetch(path, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': authHeader
                },
                body: JSON.stringify(payload)
            });

            const responseText = await response.text();
            console.log('Response from CPI:', response.status, responseText);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${responseText}`);
            }

            await UPDATE(RetryHistories).set({
                outcome: 'SUCCESS',
                responseCode: response.status,
                notes: `Sucesso: ${response.statusText}`
            }).where({ errorEntry_ID: errorID, attemptNumber: errorRecord.retryCount + 1 });

            await UPDATE(Errors).set({
                retryCount: errorRecord.retryCount + 1,
                lastTriedAt: new Date().toISOString(),
                status: 'RESOLVED',
                resolvedAt: new Date().toISOString()
            }).where({ ID: errorID });

            return `Retry realizado com sucesso! Status: ${response.status}`;
            
        } catch (error) {
            console.error('Erro no retry:', error);

            await UPDATE(RetryHistories).set({
                outcome: 'FAILED',
                responseCode: error.response?.status || 0,
                notes: `Erro: ${error.message}`
            }).where({ errorEntry_ID: errorID, attemptNumber: errorRecord.retryCount + 1 });

            await UPDATE(Errors).set({
                retryCount: errorRecord.retryCount + 1,
                lastTriedAt: new Date().toISOString(),
                status: errorRecord.retryCount + 1 >= errorRecord.maxRetries ? 'RETRY_FAILED' : 'RETRYING'
            }).where({ ID: errorID });

            return req.error(500, `Retry falhou: ${error.message}`);
        }
    });
});