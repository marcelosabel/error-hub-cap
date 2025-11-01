sap.ui.define([
    "sap/ui/core/mvc/XMLView",
    "sap/ui/model/odata/v4/ODataModel"
], function(XMLView, ODataModel) {
    "use strict";

    // Cria o modelo OData
    var oModel = new ODataModel({
        serviceUrl: "/error-service/",
        synchronizationMode: "None",
        operationMode: "Server"
    });
    
    // Cria e exibe a view
    XMLView.create({
        viewName: "errorhub.ui.view.Main",
        id: "mainView"
    }).then(function(oView) {
        oView.setModel(oModel);
        oView.placeAt("content");
    });
});