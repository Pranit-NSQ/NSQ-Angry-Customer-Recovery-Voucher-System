var ComplaintValidation = ComplaintValidation || {};


// Fields required when Submit Complaint = Yes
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
    ...ComplaintValidation.requiredFields,
    "trap_noticegivenhours",
    "trap_alternateshowofferedwithin7days"
];


// 1. Validate Complaint Date
ComplaintValidation.validateComplaintDate = function (executionContext) {

    var formContext = executionContext.getFormContext();

    var dateField = formContext.getAttribute("trap_complaintdate");
    var dateControl = formContext.getControl("trap_complaintdate");

    if (!dateField || !dateControl) {
        return;
    }

    dateControl.clearNotification("FutureDateError");

    var complaintDate = dateField.getValue();

    if (!complaintDate) {
        return;
    }

    if (complaintDate > new Date()) {

        dateControl.setNotification(
            "Complaint Date and Time cannot be in the future.",
            "FutureDateError"
        );
    }
};


// 2. Handle Overridden Severity
ComplaintValidation.handleOverriddenSeverity = function (executionContext) {

    var formContext = executionContext.getFormContext();

    var severityField = formContext.getAttribute("trap_overriddenseverity");
    var justificationField = formContext.getAttribute("trap_overriddenjustification");
    var justificationControl = formContext.getControl("trap_overriddenjustification");

    if (!severityField || !justificationField || !justificationControl) {
        return;
    }

    var severityValue = severityField.getValue();

    // Clear old justification when severity changes
    justificationField.setValue(null);

    if (severityValue === 1 || severityValue === 2 || severityValue === 3) {

        justificationControl.setVisible(true);
        justificationField.setRequiredLevel("required");

    } else {

        justificationField.setRequiredLevel("none");
        justificationControl.setVisible(false);
    }
};


// 3. Make fields mandatory during submission
ComplaintValidation.validateRequiredFields = function (executionContext) {

    var formContext = executionContext.getFormContext();

    var submit = formContext.getAttribute("trap_submitcomplaint").getValue();
    var incidentType = formContext.getAttribute("trap_incidenttype").getValue();

    // Customer is always mandatory
    var customer = formContext.getAttribute("trap_customer");

    if (customer) {
        customer.setRequiredLevel("required");
    }

    // Other intake fields
    ComplaintValidation.requiredFields.forEach(function (fieldName) {

        var field = formContext.getAttribute(fieldName);

        if (field) {
            field.setRequiredLevel(submit === true ? "required" : "none");
        }
    });

    // Incident-specific fields
    var notice = formContext.getAttribute("trap_noticegivenhours");
    var alternate = formContext.getAttribute("trap_alternateshowofferedwithin7days");

    if (notice) {
        notice.setRequiredLevel("none");
    }

    if (alternate) {
        alternate.setRequiredLevel("none");
    }

    if (submit === true) {

        // Show Postponement
        if (incidentType === 1 && notice) {
            notice.setRequiredLevel("required");
        }

        // Show Cancellation
        if (incidentType === 2 && alternate) {
            alternate.setRequiredLevel("required");
        }
    }
};


// 4. Lock intake fields based on Complaint Status
ComplaintValidation.lockComplaintFields = function (executionContext) {

    var formContext = executionContext.getFormContext();

    var status = formContext.getAttribute("trap_complaintstatus").getValue();

    // Draft = 1, Info Requested = 4
    var isDraft = status === 1;
    var isInfoRequested = status === 4;

    // Fields editable during Info Requested
    var editableFields = [
        "trap_incidenttype",
        "trap_issuesummary",
        "trap_description",
        "trap_bookingreference",
        "trap_showname",
        "trap_showidentifier",
        "trap_noticegivenhours",
        "trap_alternateshowofferedwithin7days"
    ];

    ComplaintValidation.lockFields.forEach(function (fieldName) {

        var field = formContext.getAttribute(fieldName);

        if (!field) {
            return;
        }

        field.controls.forEach(function (control) {

            if (isDraft) {

                // Draft: all intake fields editable
                control.setDisabled(false);

            } else if (isInfoRequested) {

                // Only permitted fields editable
                control.setDisabled(!editableFields.includes(fieldName));

            } else {

                // Other statuses: lock intake fields
                control.setDisabled(true);
            }
        });
    });
};


// 5. Customer Satisfaction Validation
ComplaintValidation.validateCustomerSatisfaction = function (executionContext) {

    var formContext = executionContext.getFormContext();

    var status = formContext.getAttribute("trap_complaintstatus").getValue();

    var satisfactionField = formContext.getAttribute("trap_customersatisfaction");

    if (!satisfactionField) {
        return;
    }

    // Closed = 7
    var isClosed = status === 7;

    // Visible and required only when Closed
    satisfactionField.setRequiredLevel(isClosed ? "required" : "none");

    satisfactionField.controls.forEach(function (control) {

        control.setVisible(isClosed);

        // Allow feedback entry when Closed
        control.setDisabled(false);
    });
};


// 6. Run validations when form opens
ComplaintValidation.onLoad = function (executionContext) {

    ComplaintValidation.validateRequiredFields(executionContext);

    ComplaintValidation.lockComplaintFields(executionContext);

    ComplaintValidation.validateCustomerSatisfaction(executionContext);

    ComplaintValidation.validateComplaintDate(executionContext);
};