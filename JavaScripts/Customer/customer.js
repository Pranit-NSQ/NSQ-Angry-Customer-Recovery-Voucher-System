function validateCustomerFields(executionContext) {

    var formContext = executionContext.getFormContext();
    var eventArgs = executionContext.getEventArgs();

    try {

        // Get field attributes
        var firstNameAttr = formContext.getAttribute("firstname");
        var lastNameAttr = formContext.getAttribute("lastname");
        var telephoneAttr = formContext.getAttribute("telephone1");

        // Get field controls
        var firstNameControl = formContext.getControl("firstname");
        var lastNameControl = formContext.getControl("lastname");
        var telephoneControl = formContext.getControl("telephone1");

        // Get field values safely
        var firstName = firstNameAttr ? firstNameAttr.getValue() : null;
        var lastName = lastNameAttr ? lastNameAttr.getValue() : null;
        var telephone = telephoneAttr ? telephoneAttr.getValue() : null;

        // Validation patterns
        var namePattern = /^[A-Za-z]+(?:[ '-][A-Za-z]+)*$/;
        var phonePattern = /^\+91[0-9]{10}$/;

        var isValid = true;

        // Clear previous notifications
        if (firstNameControl)
            firstNameControl.clearNotification("firstname_error");

        if (lastNameControl)
            lastNameControl.clearNotification("lastname_error");

        if (telephoneControl)
            telephoneControl.clearNotification("telephone_error");

        formContext.ui.clearFormNotification("customer_validation_error");

        // Validate First Name
        if (firstName && !namePattern.test(firstName.trim())) {

            if (firstNameControl) {
                firstNameControl.setNotification(
                    "First Name must contain only letters, spaces, apostrophes or hyphens.",
                    "firstname_error"
                );
            }

            isValid = false;
        }

        // Validate Last Name
        if (lastName && !namePattern.test(lastName.trim())) {

            if (lastNameControl) {
                lastNameControl.setNotification(
                    "Last Name must contain only letters, spaces, apostrophes or hyphens.",
                    "lastname_error"
                );
            }

            isValid = false;
        }

        // Validate Business Phone
        if (telephone && !phonePattern.test(telephone.trim())) {

            if (telephoneControl) {
                telephoneControl.setNotification(
                    "Business Phone must be +91 followed by exactly 10 digits.",
                    "telephone_error"
                );
            }

            isValid = false;
        }

        // Prevent saving when validation fails
        if (!isValid) {

            formContext.ui.setFormNotification(
                "Please correct the highlighted fields before saving.",
                "ERROR",
                "customer_validation_error"
            );

            // Prevent save only during OnSave event
            if (eventArgs && eventArgs.preventDefault) {
                eventArgs.preventDefault();
            }
        }

    } catch (error) {

        // Log unexpected errors for debugging
        console.error("Customer Validation Error:", error);

        // Show user-friendly error
        formContext.ui.setFormNotification(
            "An error occurred during Customer validation. Please contact your administrator.",
            "ERROR",
            "customer_validation_error"
        );

        // Prevent saving if validation encounters an error
        if (eventArgs && eventArgs.preventDefault) {
            eventArgs.preventDefault();
        }
    }
}







// Validate that at least one contact detail is provided
function validateContactInformation(executionContext) {

    var formContext = executionContext.getFormContext();

    try {

        // Get Email and Business Phone attributes
        var emailAttr = formContext.getAttribute("emailaddress1");
        var phoneAttr = formContext.getAttribute("telephone1");

        // Get field values safely
        var email = emailAttr ? emailAttr.getValue() : null;
        var phone = phoneAttr ? phoneAttr.getValue() : null;

        // Clear previous notification
        formContext.ui.clearFormNotification("contact_info_error");

        // Check whether both fields are empty
        var isEmailEmpty = !email || email.trim() === "";
        var isPhoneEmpty = !phone || phone.trim() === "";

        if (isEmailEmpty && isPhoneEmpty) {

            // Display error at form level
            formContext.ui.setFormNotification(
                "Please enter at least one contact information: Email or Business Phone.",
                "ERROR",
                "contact_info_error"
            );

            // Prevent saving the form
            var eventArgs = executionContext.getEventArgs();

            if (eventArgs && eventArgs.preventDefault) {
                eventArgs.preventDefault();
            }
        }

    } catch (error) {

        // Log unexpected errors
        console.error("Contact Information Validation Error:", error);

        formContext.ui.setFormNotification(
            "Unable to validate contact information. Please contact your administrator.",
            "ERROR",
            "contact_info_error"
        );

        // Prevent save if validation fails unexpectedly
        var eventArgs = executionContext.getEventArgs();

        if (eventArgs && eventArgs.preventDefault) {
            eventArgs.preventDefault();
        }
    }
}