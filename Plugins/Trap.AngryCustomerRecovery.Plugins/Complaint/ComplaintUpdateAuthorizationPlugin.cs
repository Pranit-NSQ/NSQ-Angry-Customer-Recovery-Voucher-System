using System;
using Microsoft.Xrm.Sdk;
using Microsoft.Xrm.Sdk.Query;

namespace Trap.AngryCustomerRecovery.Plugins
{
    /// <summary>
    /// This plug-in controls Complaint updates performed by Executives.
    ///
    /// Executive can update a Complaint only when:
    /// 1. The Complaint belongs to the Executive.
    /// 2. Existing Complaint Status is Draft or Info Requested.
    /// 3. Executive is not changing Supervisor-only columns.
    ///
    /// </summary>
    public class ComplaintUpdateAuthorizationPlugin : IPlugin
    {
        private const string ComplaintTableName = "trap_complaint";

        private const string ComplaintStatusColumn = "trap_complaintstatus";


        private const string OwnerColumn = "ownerid";


        private const int DraftStatusValue = 1; 

        private const int InfoRequestedStatusValue = 4; 


        private const string ExecutiveRoleName = "Angry Customer - Customer Service Executive";


        // During registration, Pre-Image alias must be exactly:
        // PreImage
        private const string PreImageAlias = "PreImage";


        public void Execute(IServiceProvider serviceProvider)
        {
            // Tracing writes technical execution details into Dataverse Plug-in Trace Log.
            ITracingService tracingService = (ITracingService)serviceProvider.GetService(typeof(ITracingService));

            // Context provides message, stage, user, target and images.
            IPluginExecutionContext context =
                (IPluginExecutionContext)serviceProvider.GetService(typeof(IPluginExecutionContext));

            // Factory is used to create Dataverse service.
            IOrganizationServiceFactory serviceFactory =
                (IOrganizationServiceFactory)serviceProvider.GetService(typeof(IOrganizationServiceFactory));

            // Service runs using the current plug-in execution user.
            IOrganizationService service =
                serviceFactory.CreateOrganizationService(
                    context.UserId);

            try
            {
                tracingService.Trace(
                    "ComplaintUpdateAuthorizationPlugin started.");

                // Step 1: Run only for Update message
                if (context.MessageName != "Update")
                {
                    tracingService.Trace(
                        "Message is not Update. Plug-in stopped.");

                    return;
                }

                // Pre-Operation stage number is 20.
                if (context.Stage != 20)
                {
                    tracingService.Trace(
                        "Stage is not Pre-Operation. Plug-in stopped.");

                    return;
                }

                // Step 2: Get updated Complaint from Target.
                
                if (!context.InputParameters.Contains("Target"))
                {
                    tracingService.Trace(
                        "Target was not found. Plug-in stopped.");

                    return;
                }

                Entity target = context.InputParameters["Target"] as Entity;

                if (target == null)
                {
                    tracingService.Trace(
                        "Target is not an Entity. Plug-in stopped.");

                    return;
                }

                // Confirm that the target is Complaint.
                if (target.LogicalName != ComplaintTableName)
                {
                    tracingService.Trace(
                        "Target is not Complaint. Plug-in stopped.");

                    return;
                }

                tracingService.Trace(
                    "Complaint Target received. Complaint ID: {0}",
                    target.Id);

                // Step 3: Get current values from Pre-Image.
                if (!context.PreEntityImages.Contains(PreImageAlias))
                {
                    throw new InvalidPluginExecutionException(
                        "Complaint validation cannot run because " +
                        "the required Pre-Image is missing.");
                }

                Entity preImage = context.PreEntityImages[PreImageAlias];

                tracingService.Trace("Pre-Image retrieved successfully.");


                // Step 4: Check whether current user is Executive.
               
                bool isExecutive =
                    UserHasRole(
                        service,
                        context.InitiatingUserId,
                        ExecutiveRoleName,
                        tracingService);

                if (isExecutive == false)
                {
                    tracingService.Trace(
                        "Current user is not Executive. " +
                        "Executive validation skipped.");

                    return;
                }

                tracingService.Trace("Executive role found for current user.");


                // Step 5: Executive can update only own Complaint.
                EntityReference owner =
                    preImage.GetAttributeValue<EntityReference>(
                        OwnerColumn);

                if (owner == null)
                {
                    throw new InvalidPluginExecutionException(
                        "Complaint owner could not be identified.");
                }

                tracingService.Trace(
                    "Complaint Owner ID: {0}",
                    owner.Id);

                tracingService.Trace(
                    "Current User ID: {0}",
                    context.InitiatingUserId);

                // Executive owns the Complaint only when owner is a
                // system user and IDs match.
                bool complaintBelongsToExecutive =
                    owner.LogicalName == "systemuser"
                    &&
                    owner.Id == context.InitiatingUserId;

                if (complaintBelongsToExecutive == false)
                {
                    throw new InvalidPluginExecutionException(
                        "Customer Service Executives can update only " +
                        "Complaints owned by them.");
                }

                tracingService.Trace("Ownership validation passed.");


                // Step 6: Read existing Complaint Status.
               
                // Pre-Image is used because Target might not contain
                // Status when user changes another field.
                OptionSetValue existingStatus =
                    preImage.GetAttributeValue<OptionSetValue>(
                        ComplaintStatusColumn);

                if (existingStatus == null)
                {
                    throw new InvalidPluginExecutionException(
                        "Complaint Status could not be identified.");
                }

                tracingService.Trace(
                    "Existing Complaint Status value: {0}",
                    existingStatus.Value);


                // Executive can edit only Draft or Info Requested.
                bool statusAllowsExecutiveUpdate =
                    existingStatus.Value == DraftStatusValue
                    ||
                    existingStatus.Value == InfoRequestedStatusValue;

                if (statusAllowsExecutiveUpdate == false)
                {
                    throw new InvalidPluginExecutionException(
                        "Customer Service Executives can edit only " +
                        "their own Draft or Info Requested Complaints.");
                }

                tracingService.Trace(
                    "Status validation passed.");


                // Step 7: Block Supervisor-only columns.

                ValidateSupervisorFields(
                    target,
                    tracingService);


                // All Executive validations passed.
                tracingService.Trace(
                    "All Complaint update validations passed.");

                tracingService.Trace(
                    "ComplaintUpdateAuthorizationPlugin completed.");
            }
            catch (InvalidPluginExecutionException)
            {
                // Business validation messages are passed unchanged
                // so users see the meaningful error on the form.
                tracingService.Trace(
                    "Business validation failed.");

                throw;
            }
            catch (Exception ex)
            {
                // Technical exception is traced for administrator.
                tracingService.Trace(
                    "Unexpected error: {0}",
                    ex.ToString());

                // Users receive a clean message without technical data.
                throw new InvalidPluginExecutionException(
                    "An unexpected error occurred while validating " +
                    "the Complaint update. Contact the administrator.");
            }
        }

        /// Checks whether a user has the specified Security Role.
        private bool UserHasRole(
            IOrganizationService service,
            Guid userId,
            string requiredRoleName,
            ITracingService tracingService)
        {
            tracingService.Trace(
                "Checking role: {0}",
                requiredRoleName);

            // Query the Role table.
            QueryExpression roleQuery =
                new QueryExpression("role");

            // Retrieve only the Role Name.
            roleQuery.ColumnSet =
                new ColumnSet("name");

            // Link Role to the System User Role intersection table.
            LinkEntity userRoleLink =
                roleQuery.AddLink(
                    "systemuserroles",
                    "roleid",
                    "roleid");

            // Return roles assigned to the current user.
            userRoleLink.LinkCriteria.AddCondition(
                "systemuserid",
                ConditionOperator.Equal,
                userId);

            EntityCollection roles =
                service.RetrieveMultiple(roleQuery);

            tracingService.Trace(
                "Number of roles found: {0}",
                roles.Entities.Count);

            // Loop through user roles one by one.
            foreach (Entity role in roles.Entities)
            {
                string roleName =
                    role.GetAttributeValue<string>("name");

                tracingService.Trace(
                    "Assigned role: {0}",
                    roleName);

                // Ignore letter casing while comparing role names.
                if (string.Equals(
                    roleName,
                    requiredRoleName,
                    StringComparison.OrdinalIgnoreCase))
                {
                    tracingService.Trace(
                        "Required Executive role found.");

                    return true;
                }
            }

            tracingService.Trace(
                "Required Executive role was not found.");

            return false;
        }


        /// <summary>
        /// Prevents Executive from changing Supervisor-controlled
        /// Complaint columns.
        /// </summary>
        private void ValidateSupervisorFields(
            Entity target,
            ITracingService tracingService)
        {
            tracingService.Trace(
                "Checking Supervisor-controlled columns.");


            string supervisorDecisionColumn = "trap_supervisordecision";

            string decisionCommentsColumn = "trap_decisioncomments";

            string overriddenSeverityColumn = "trap_overriddenseverity";

            string overrideReasonColumn = "trap_overriddenjustification";

            string reopenComplaintColumn = "trap_reopencomplaint";

            string reopenReasonColumn = "trap_reopenjustification";



            if (target.Contains(supervisorDecisionColumn))
            {
                BlockSupervisorField(
                    "Supervisor Decision",
                    tracingService);
            }

            if (target.Contains(decisionCommentsColumn))
            {
                BlockSupervisorField(
                    "Decision Comments",
                    tracingService);
            }

            if (target.Contains(overriddenSeverityColumn))
            {
                BlockSupervisorField(
                    "Overridden Severity",
                    tracingService);
            }

            if (target.Contains(overrideReasonColumn))
            {
                BlockSupervisorField(
                    "Override Justification",
                    tracingService);
            }

            if (target.Contains(reopenComplaintColumn))
            {
                BlockSupervisorField(
                    "Reopen Complaint",
                    tracingService);
            }

            if (target.Contains(reopenReasonColumn))
            {
                BlockSupervisorField(
                    "Reopen Justification",
                    tracingService);
            }

            tracingService.Trace(
                "No Supervisor-controlled column was changed.");
        }

        private void BlockSupervisorField(
            string fieldDisplayName,
            ITracingService tracingService)
        {
            tracingService.Trace(
                "Executive attempted to change protected field: {0}",
                fieldDisplayName);

            throw new InvalidPluginExecutionException(
                "Customer Service Executives cannot change " +
                fieldDisplayName + ".");
        }
    }
}