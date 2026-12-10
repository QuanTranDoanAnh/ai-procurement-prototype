/**
 * Ask about Procurement Data (simulated): the "one assistant" of the solution architecture,
 * section 6.4, shown as a separate app (slice S14, DEV-002, D-067, D-068). It answers questions with
 * the records it is based on, each with its status as stored by the services. It reads only: no
 * operation of this service writes, and the tools behind it are plain reads (S14-02). Nothing of a
 * conversation is stored.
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
    /** A question that prepared mode does not answer, or no answer from the model */
    unsupported : Boolean;
  }

  /** A suggested question in the language of the request */
  type Suggestion {
    id   : String(20);
    text : String(200);
  }

  /** The suggested questions to start with */
  function suggestions()                                                              returns many Suggestion;

  /**
   * Answers a question. `suggestion` names a suggested question (prepared mode answers only
   * these); `history` holds the earlier questions and answers of the same screen as JSON, so that
   * the model can follow up. Reads only.
   */
  action   ask(question : String(500), suggestion : String(20), history : LargeString) returns Answer;
}
