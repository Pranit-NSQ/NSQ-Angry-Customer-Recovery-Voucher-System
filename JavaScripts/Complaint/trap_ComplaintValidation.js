var ComplaintValidation = ComplaintValidation || {};

ComplaintValidation.validateComplaintDate = function (executionContext) {

    var formContext = executionContext.getFormContext();

    var complaintDate = formContext.getAttribute("trap_complaintdate").getValue();

    if (!complaintDate) {
        return;
    }

    var currentDateTime = new Date();

    if (complaintDate > currentDateTime) {

        formContext.getControl("trap_complaintdate")
            .setNotification(
                "Complaint Date and Time cannot be in the future.",
                "FutureDateError"
            );
    }
    else {

        formContext.getControl("trap_complaintdate")
            .clearNotification("FutureDateError");
    }
};