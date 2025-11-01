sap.ui.define([
    "sap/ui/core/UIComponent",
    "sap/ui/model/json/JSONModel"
], function (UIComponent, JSONModel) {
    "use strict";

    return UIComponent.extend("errorhub.ui.Component", {
        metadata: {
            manifest: "json"
        },

        init: function () {
            // Chama o init do pai
            UIComponent.prototype.init.apply(this, arguments);
            
            // Cria o router
            this.getRouter().initialize();
        }
    });
});