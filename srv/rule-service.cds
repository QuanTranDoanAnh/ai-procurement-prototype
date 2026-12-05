using {ws.procurement as db} from '../db/schema';

/**
 * Rule review and open items (journey E, PROTOTYPE-ARCHITECTURE.md sections 4.4 and 6; slice S10).
 * Only the owner of a tab decides its proposals and signs it off; only the SLM process owner
 * activates a version. The proposals are prepared data that stand in for a model's proposal; the
 * comment of the workbook is returned as written, as plain text. Rules are read-only.
 */
@requires: 'authenticated-user'
service RuleService @(path: '/odata/v4/rules') {

  @readonly
  entity RuleVersions      as projection on db.RuleVersions {
        *,
        // Semantic state of the version state: active positive, in review information, superseded neutral (D-056)
        case state.code
          when 'ACTIVE' then 3
          when 'IN_REVIEW' then 5
          else 0
        end                as criticality : Integer,
        tabs               : Association to many TabReviews
                               on tabs.ruleVersion = $self,
        proposals          : Association to many RuleProposals
                               on proposals.ruleVersion = $self,
        rules              : Association to many QualificationRules
                               on rules.ruleVersion = $self,
        history            : Association to many HistoryEntries
                               on  history.objectKey  = version
                               and history.objectType = 'RuleVersion',
        // Number of rules of the version
        virtual null       as ruleCount      : Integer,
        // "6 of 8 comments decided"
        virtual null       as proposalsText  : String(100),
        // What activating does, or why it is not possible
        virtual null       as activationNote : String(400),
        // The signed-in user can activate: the SLM process owner, every tab in scope signed off, in review
        virtual null       as activatable    : Boolean
      }
      actions {
        /** Activates the version as a whole; the active version becomes superseded */
        action activate() returns RuleVersions;
      };

  @readonly
  entity TabReviews        as projection on db.TabReviews {
        *,
        tab.name           as tabName,
        tab.owner          as owner,
        tab.function       as function,
        // Signed off positive, in review information, not in scope neutral (D-056)
        case state.code
          when 'SIGNED_OFF' then 3
          when 'IN_REVIEW' then 5
          else 0
        end                as criticality : Integer,
        // "In review, 6 of 8 comments decided"; "Signed off"; "Not in scope"
        virtual null       as stateText   : String(100),
        // Why the tab can or cannot be signed off now
        virtual null       as signOffNote : String(300),
        // The signed-in user owns the tab, it is in review and no proposal is open
        virtual null       as signable    : Boolean
      }
      actions {
        /** Signs off the tab. Only its owner, only when no proposal of the tab is open */
        action signOffTab() returns TabReviews;
      };

  @readonly
  entity RuleProposals     as projection on db.RuleProposals {
        *,
        tab.name           as tabName,
        tab.owner          as owner,
        // The rule the proposal belongs to: the row of the same tab in the same version
        rule               : Association to one QualificationRules
                               on  rule.ruleVersion = ruleVersion
                               and rule.tab         = tab
                               and rule.workbookRow = workbookRow,
        // Open information, accepted and corrected positive, rejected neutral (D-056)
        case state.code
          when 'OPEN' then 5
          when 'ACCEPTED' then 3
          when 'CORRECTED' then 3
          else 0
        end                as criticality : Integer,
        // "HSE tab, row 302"
        virtual null       as titleText         : String(60),
        // The product group and the requirement of the row
        virtual null       as productGroupName  : String(80),
        virtual null       as requirementName   : String(80),
        virtual null       as flagName          : String(20),
        // "HSE tab, row 302 · On-site installation services · Construction site safety (CDM) · No* · All operating companies"
        virtual null       as ruleText          : String(400),
        // "Accepted by Katrin Vogel on …"; "Open"; "Open: needs a manual rule"
        virtual null       as decisionText      : String(200),
        // The condition that applies after the decision, in words
        virtual null       as finalConditionText : String(200),
        // Who decides this proposal, in words
        virtual null       as decideNote        : String(300),
        // The signed-in user owns the tab and the proposal is open
        virtual null       as decidable         : Boolean
      }
      actions {
        /** Takes the proposed condition */
        action acceptProposal()                                         returns RuleProposals;
        /** Takes the owner's condition instead of the proposed one */
        action correctProposal(conditionType : String(20)  @title: '{i18n>ConditionType}',
                       conditionValue : String(20) @title: '{i18n>ConditionValue}') returns RuleProposals;
        /** Discards the proposal; the row applies by its flag alone. Not for a row with the flag No* */
        action rejectProposal()                                         returns RuleProposals;
      };

  @readonly
  entity QualificationRules as projection on db.QualificationRules {
        *,
        tab.name           as tabName,
        proposal           : Association to one RuleProposals
                               on  proposal.ruleVersion = ruleVersion
                               and proposal.tab         = tab
                               and proposal.workbookRow = workbookRow,
        // "Operating companies in Germany"; "All operating companies"
        virtual null       as scopeText      : String(100),
        // The condition that applies, in words; for an open proposal the row takes part in no check
        virtual null       as conditionText  : String(200),
        // "Not yet decided: takes part in no check"; "Accepted"; empty for a row without a proposal
        virtual null       as proposalText   : String(200),
        virtual null       as proposalCriticality : Integer
      };

  @readonly
  entity OpenItems         as projection on db.OpenItems;

  @readonly
  entity HistoryEntries    as projection on db.HistoryEntries {
        *,
        // The detail of an entry in words
        virtual null as detailText : String(300)
      };

  @readonly
  entity WorkbookTabs      as projection on db.WorkbookTabs;

  @readonly
  entity ProductGroups     as projection on db.ProductGroups;

  @readonly
  entity Requirements      as projection on db.Requirements;

  @readonly
  entity Functions         as projection on db.Functions;

  @readonly
  entity OperatingCompanies as projection on db.OperatingCompanies;

  @readonly
  entity RuleVersionStates as projection on db.RuleVersionStates;

  @readonly
  entity TabReviewStates   as projection on db.TabReviewStates;

  @readonly
  entity ProposalStates    as projection on db.ProposalStates;

  @readonly
  entity RuleFlags         as projection on db.RuleFlags;

  @readonly
  entity ConditionTypes    as projection on db.ConditionTypes;

  @readonly
  entity OpenItemKinds     as projection on db.OpenItemKinds;

  @readonly
  entity ExceptionRequestStates as projection on db.ExceptionRequestStates;

  @readonly
  entity HistoryEvents     as projection on db.HistoryEvents;
}
