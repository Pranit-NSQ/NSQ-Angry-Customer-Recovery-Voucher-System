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


// Run when Overridden Severity changes
ComplaintValidation.handleOverriddenSeverity = function (executionContext) {

    // Get current form
    var formContext = executionContext.getFormContext();

    // Get severity field
    var severityField = formContext.getAttribute("trap_overriddenseverity");

    // Get justification field
    var justificationField = formContext.getAttribute("trap_overriddenjustification");

    // Get justification control
    var justificationControl = formContext.getControl("trap_overriddenjustification");

    // Stop if fields are missing
    if (!severityField || !justificationField || !justificationControl) {
        return;
    }

    // Get selected severity value
    var severityValue = severityField.getValue();

    // Always clear old justification when severity changes
    justificationField.setValue(null);

    // Check selected severity
    if (
        severityValue === 1 ||
        severityValue === 2 ||
        severityValue === 3
    ) {

        // Show justification
        justificationControl.setVisible(true);

        // Make justification mandatory
        justificationField.setRequiredLevel("required");

    } else {

        // Make justification optional
        justificationField.setRequiredLevel("none");

        // Hide justification
        justificationControl.setVisible(false);
    }
};