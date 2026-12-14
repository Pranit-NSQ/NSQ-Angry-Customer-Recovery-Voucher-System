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









var ComplaintValidation = ComplaintValidation || {};

// Fields required only when Submit Complaint = Yes
ComplaintValidation.requiredFields = [
    "trap_incidenttype",
    "trap_issuesummary",
    "trap_description",
    "trap_complaintdate",
    "trap_channel",
    "trap_bookingreference",
    "trap_showname",
    "trap_showidentifier"
];

// Fields that should be locked based on Complaint Status
ComplaintValidation.lockFields = [
    "trap_customer",
    ...ComplaintValidation.requiredFields
];


// Make fields mandatory based on Submit Complaint
ComplaintValidation.validateRequiredFields = function (executionContext) {

    var formContext = executionContext.getFormContext();

    var submit = formContext.getAttribute("trap_submitcomplaint").getValue();

    // Customer is ALWAYS mandatory
    formContext.getAttribute("trap_customer").setRequiredLevel("required");

    // Other fields are mandatory only when Submit Complaint = Yes
    ComplaintValidation.requiredFields.forEach(function (fieldName) {

        var field = formContext.getAttribute(fieldName);

        if (field) {
            field.setRequiredLevel(submit === true ? "required" : "none");
        }

    });
};


// Lock intake fields based on Complaint Status
ComplaintValidation.lockComplaintFields = function (executionContext) {

    var formContext = executionContext.getFormContext();

    var status = formContext.getAttribute("trap_complaintstatus").getValue();

    // Draft = 1, Info Requested = 4
    var isDraft = status === 1;
    var isInfoRequested = status === 4;

    ComplaintValidation.lockFields.forEach(function (fieldName) {

        var field = formContext.getAttribute(fieldName);

        if (!field) {
            return;
        }

        field.controls.forEach(function (control) {

            // Draft: all intake fields editable
            if (isDraft) {
                control.setDisabled(false);
            }

            // Info Requested: Customer stays locked
            else if (isInfoRequested) {
                control.setDisabled(fieldName === "trap_customer");
            }

            // Other statuses: lock intake fields
            else {
                control.setDisabled(true);
            }

        });

    });
};


// Run validations when form opens
ComplaintValidation.onLoad = function (executionContext) {

    ComplaintValidation.validateRequiredFields(executionContext);

    ComplaintValidation.lockComplaintFields(executionContext);

};