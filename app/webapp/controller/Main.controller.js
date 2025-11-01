sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageBox",
    "sap/m/MessageToast"
], function (Controller, MessageBox, MessageToast) {
    "use strict";

    return Controller.extend("errorhub.ui.controller.Main", {
        onInit: function () {
            // Model já foi setado no index.html
        },

        onRefresh: function () {
            this.getView().getModel().refresh();
            MessageToast.show("Dados atualizados");
        },

        onRetry: function (oEvent) {
            var oButton = oEvent.getSource();
            var ctx = oButton.getBindingContext();
            var oModel = this.getView().getModel();
            var errorID = ctx.getObject().ID;

            MessageBox.confirm("Deseja reprocessar este erro?", {
                title: "Confirmar Retry",
                onClose: function (sAction) {
                    if (sAction === MessageBox.Action.OK) {
                        // Chama a action no nível do serviço
                        var oAction = oModel.bindContext("/retry(...)");
                        oAction.setParameter("errorID", errorID);

                        oAction.execute()
                            .then(function () {
                                MessageToast.show("Retry iniciado com sucesso!");
                                oModel.refresh();
                            })
                            .catch(function (err) {
                                console.error("Erro no retry:", err);
                                MessageBox.error("Falha ao iniciar retry!");
                            });
                    }
                }
            });
        },

        onResolve: function (oEvent) {
            var oButton = oEvent.getSource();
            var ctx = oButton.getBindingContext();
            var oModel = this.getView().getModel();

            MessageBox.prompt("Descreva a resolução:", {
                title: "Resolver Erro",
                onClose: function (sAction, sResolution) {
                    if (sAction === MessageBox.Action.OK && sResolution) {
                        var oBoundAction = oModel.bindContext("markResolved(...)", ctx);
                        oBoundAction.setParameter("resolution", sResolution);

                        oBoundAction.execute()
                            .then(function () {
                                MessageToast.show("Erro resolvido!");
                                oModel.refresh();
                            })
                            .catch(function (err) {
                                console.error("Erro ao resolver:", err);
                                MessageBox.error("Falha ao resolver erro!");
                            });
                    }
                }
            });
        },

        onAssign: function (oEvent) {
            var oButton = oEvent.getSource();
            var ctx = oButton.getBindingContext();
            var oModel = this.getView().getModel();

            MessageBox.prompt("Atribuir para qual usuário?", {
                title: "Atribuir Erro",
                onClose: function (sAction, sUser) {
                    if (sAction === MessageBox.Action.OK && sUser) {
                        var oBoundAction = oModel.bindContext("assignTo(...)", ctx);
                        oBoundAction.setParameter("user", sUser);

                        oBoundAction.execute()
                            .then(function () {
                                MessageToast.show("Erro atribuído!");
                                oModel.refresh();
                            })
                            .catch(function (err) {
                                console.error("Erro ao atribuir:", err);
                                MessageBox.error("Falha ao atribuir erro!");
                            });
                    }
                }
            });
        },

        onDelete: function (oEvent) {
            var oButton = oEvent.getSource();
            var ctx = oButton.getBindingContext();

            MessageBox.confirm("Tem certeza que deseja deletar este erro?", {
                title: "Confirmar Exclusão",
                onClose: function (sAction) {
                    if (sAction === MessageBox.Action.OK) {
                        ctx.delete()
                            .then(function () {
                                MessageToast.show("Erro deletado com sucesso!");
                            })
                            .catch(function (err) {
                                console.error("Erro ao deletar:", err);
                                MessageBox.error("Falha ao deletar erro!");
                            });
                    }
                }
            });
        }
    });
});