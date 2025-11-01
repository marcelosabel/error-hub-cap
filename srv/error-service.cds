using com.minhaempresa.errhub as eh from '../db/schema';

service ErrorService {
    entity Errors as projection on eh.ErrorEntry;
    entity RetryHistories as projection on eh.RetryHistory;
    
    // Action bound ao serviço, não à entidade
    action retry(errorID: UUID);
}