// =============================================
// File Name : ComplaintBPFSwitcher.js
// Table : Complaint
// Project : Angry Customer Recovery Voucher System
//
// Implemented Validations:
// Automatic Business Process Flow Switching
//
// =============================================

var Complaint = Complaint || {};

/*
=================================================
Function Name :
switchBPF

Purpose :
Automatically switch the Business Process Flow
based on the selected Supervisor Decision.

Approve
→ Complaint Resolution Process

Reject
→ Supervisor Decision Rejected

Send Back
→ Send Back Supervisor Decision

Info Requested
→ Info Requested Supervisor Decision

Registered Events:
1. Form On Load
2. Supervisor Decision On Change
=================================================
*/
Complaint.switchBPF = function (executionContext) {

    // Get current form context
    var formContext = executionContext.getFormContext();

    // Get Supervisor Decision field
    var decisionAttribute =
        formContext.getAttribute("trap_supervisordecision");

    // Exit if field not found
    if (!decisionAttribute) {
        return;
    }

    // Exit if empty
    if (decisionAttribute.getValue() === null) {
        return;
    }

    // Get selected text
    var decision =
        decisionAttribute.getText();

    // Exit if blank
    if (!decision) {
        return;
    }

    // Get all enabled BPFs
    formContext.data.process.getEnabledProcesses(
        function (processes) {

            var requiredProcessName = "";

            // Approve
            if (decision === "Approve") {

                requiredProcessName =
                    "Complaint- Complaint Resolution Process";
            }

            // Reject
            else if (decision === "Reject") {

                requiredProcessName =
                    "Complaint- Supervisor Decision Rejected";
            }

            // Info Requested
            else if (decision === "Send Back") {

                requiredProcessName =
                    "Complaint- Info Requested Send back flow";
            }

            // Find and activate required BPF
            for (var processId in processes) {

                if (
                    processes[processId] ===
                    requiredProcessName
                ) {

                    formContext.data.process.setActiveProcess(
                        processId,
                        function (result) {

                            console.log(
                                "BPF Switch Result : " + result
                            );
                        }
                    );

                    // Stop after match found
                    break;
                }
            }
        }
    );
};