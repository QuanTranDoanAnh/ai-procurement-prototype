/**
 * Ask about Procurement Data (simulated): the "one assistant" of the solution architecture,
 * section 6.4, shown as a separate app (slice S14, DEV-002, D-067, D-068). It answers questions with
 * the records it is based on, each with its status as stored by the services; the tools behind the
 * answers are plain reads (S14-02). From slice S15 (D-069) the agent may also prepare an exception
 * request, the sending of a reply or the routing of an e-mail through the prepare operations of the
 * readiness and inquiry services. A preparation creates, sends and routes nothing: the person confirms
 * each action in the existing action confirmation, which calls the confirm operations of those
 * services. Nothing of a conversation is stored.
 */
@requires: 'authenticated-user'
service AssistantService @(path: '/odata/v4/assistant') {

  /** A record an answer is based on, with the status as stored by the service it comes from */
  type Record {
    /** SUPPLIER_GROUP, REQUIREMENT, REQUEST, MESSAGE */
    kind        : String(20);
    title       : String(200);
    subtitle    : String(300);
    /** The status word in the language of the request, as the service shows it */
    statusText  : String(60);
    /** Semantic state of the status (UI standards, section 6) */
    criticality : Integer;
    /** The shell hash that opens the record in its app */
    target      : String(400);
  }

  /**
   * An action the agent prepared (S15): what the action confirmation shows (UI-CNV-03), as returned
   * by the prepare operation of its service, and where it is confirmed
   */
  type PreparedAction {
    /** EXCEPTION, SEND, ROUTE */
    kind         : String(20);
    /** The service whose confirm operation executes it: readiness or inquiry */
    service      : String(20);
    /** The ID of the preparation in that service */
    id           : UUID;
    name         : String(200);
    system       : String(300);
    object       : String(400);
    actor        : String(120);
    content      : String(3000);
    contentLabel : String(60);
    aiGenerated  : Boolean;
    sourceText   : String(300);
    effect       : String(300);
    /** The object it acts on: the requirement or the message */
    recordKey    : String(200);
    /** S16: who prepared it through which channel and when, for an action prepared through MCP */
    channelText  : String(300);
  }

  /** The answer to one question */
  type Answer {
    question    : String(500);
    /** Plain text of the model or the prepared answer; carries the AI notice */
    text        : String(4000);
    /** Who wrote the text: SAP Business AI (simulated) and its model, or the prepared answer */
    sourceText  : String(300);
    /** Where the records come from, with rule version and time of the data (PF-12) */
    originText  : String(500);
    records     : many Record;
    /** Actions the agent prepared for an instruction, each to be confirmed by the person (S15) */
    actions     : many PreparedAction;
    /** A question that prepared mode does not answer, or no answer from the model */
    unsupported : Boolean;
  }

  /** A suggested question or instruction in the language of the request */
  type Suggestion {
    id   : String(20);
    text : String(200);
    /** QUESTION or INSTRUCTION (S15) */
    type : String(20);
  }

  /** The suggested questions and instructions to start with */
  function suggestions()                                                              returns many Suggestion;

  /**
   * Answers a question or an instruction. `suggestion` names a suggested question or instruction
   * (prepared mode answers only these); `history` holds the earlier questions and answers of the same
   * screen as JSON, so that the model can follow up. An instruction may store preparations through
   * the prepare operations of the readiness and inquiry services (S15); nothing else is written.
   */
  action   ask(question : String(500), suggestion : String(20), history : LargeString) returns Answer;

  /**
   * One record with its stored status, after the person confirmed an action (S15): kind REQUEST
   * with a request number, REQUIREMENT with scope|product group|requirement, or MESSAGE with a
   * message ID. Reads only.
   */
  function record(kind : String(20), key : String(200))                              returns Record;

  /**
   * The open actions the signed-in user prepared through the MCP adapter (S16, D-071), described in
   * the language of the request, each to be confirmed or cancelled in the action confirmation.
   * Reads only.
   */
  function agentActions()                                                             returns many PreparedAction;
}
