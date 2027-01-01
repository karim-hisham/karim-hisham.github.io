/* The skill catalogue: 30 capabilities drawn from 41 skills in seven categories. Outcomes only; the methods are not published.
   SKILLS.cats [{id,name,line,n,tint,tone}]  n = number of skills   SKILLS.flows five workflow names
   SKILLS.list [{no,sym,cat,name,does,get,when,ok,flows:[0-4]}]   ok = who approves */
(function(root){
'use strict';
var C=[['route','Route the work','Decides the order of work and who takes each request.',3,1],['day','Run the day','Turns requests into one tracker for the whole team.',9,2],['close','Close the month','Builds the files that support the balance sheet.',3,3],['cash','Treasury and cash','Keeps the cash position current and forecasts it.',3,5],['fpa','FP&A and reporting','Produces the reports that management reads.',3,4],['review','Review and audit','Checks the files and returns what is not supported.',9,6],['house','House standards','Shared rules for files, decks and messages.',11,0]]
 .map(function(c){return{id:c[0],name:c[1],line:c[2],n:c[3],tint:c[4]?'--t'+c[4]:'--mist',tone:c[4]?'--d'+c[4]:'--ink'}});
var A=[0,1,2,3,4];
var L=[
 ['Wr','route','Work router','Takes a request in plain words and sends it to the right skill.','An owner and a next step for each request','Each request','Finance manager',A],
 ['Cp','route','Controllership planning','Sets the order of work across close, controls and reporting.','A plan for the month','Before month end','Controller',[3]],
 ['Cm','route','Close management','Keeps the month-end sequence moving and shows what is holding it up.','A live closing calendar','Month end','Controller',[3]],
 ['Rc','day','Request capture','Collects what was asked in meetings, email and chat into one list, with its source.','One tracker with owners and sources','Every day','Finance manager',A],
 ['Pt','day','Priority triage','Ranks open work and proposes each person’s plan for the day.','A daily plan for each person','Every morning','Team lead',A],
 ['Rr','day','Readiness reporting','Shows where each track stands and what needs a decision.','A one-page status','Every week','Finance manager',[3,4]],
 ['Cw','day','Control watch','Scans for exceptions that a control should have caught.','A list of exceptions with amounts','Every day','Controller',[0,1,2,3]],
 ['Bs','close','Balance sheet reconciliations','Ties each balance to its support and explains the difference.','A reconciliation file for each balance','Month end','Controller',[3]],
 ['Je','close','Journal entry drafting','Drafts entries with their support, ready for a person to approve and post.','Draft entries with documents attached','Month end','Controller',[3]],
 ['Rs','close','Reconciliation summaries','Shortens long reconciliations to what a manager needs to see.','A one-page summary','Month end','Finance manager',[3]],
 ['Si','cash','Bank statement intake','Files statements by bank and month, and flags what is missing.','A complete set of statements','Every day','Treasurer',[2]],
 ['Bm','cash','Bank line matching','Proposes a match for each bank line, for a person to review before posting.','Matched lines and a list of exceptions','Every day','Treasurer',[0,1,2]],
 ['Cf','cash','13-week cash forecast','Projects weekly cash and warns when it nears the agreed minimum.','A weekly cash view with the lowest week','Every week','Treasurer',[2]],
 ['Mr','fpa','Management reporting','Refreshes the monthly pack and ties it to the closed ledger.','The monthly report pack','Month end','Finance manager',[3,4]],
 ['Dr','fpa','Dashboard refresh','Keeps interactive dashboards in step with the reports.','Dashboards with the latest figures','Every day','FP&A manager',[0,1,4]],
 ['Ip','fpa','Quarter-end investor pack','Prepares the quarterly reporting set for outside readers.','An investor pack that agrees with the accounts','Quarter end','CFO',[4]],
 ['Aw','review','Audit workpapers','Prepares evidence in a form an auditor can follow.','A file for each audit request','Year end','Controller',[3]],
 ['Br','review','Balance sheet review','Tests whether each balance is supported.','A verdict for each balance','Month end','Controller',[3]],
 ['Pl','review','P&L review','Questions movements and postings that look out of place.','Questions for the preparer','Month end','Finance manager',[3,4]],
 ['Tb','review','Trial balance commentary','Explains what moved, account by account.','A note for each account that moved','Month end','Controller',[3]],
 ['Jc','review','Judgement check','Challenges an accounting position before it is built or posted.','Points to settle before posting','When needed','Finance manager',[3]],
 ['Co','review','Commission review','Recalculates commissions and compares the result.','A recalculation with the differences','Month end','Finance manager',[0]],
 ['Pc','review','Report pack check','Confirms the pack agrees with itself and with the ledger.','A tie-out for each total','Month end','FP&A manager',[4]],
 ['Bc','review','Business case review','Tests the assumptions behind a proposal.','Questions and a range of outcomes','When needed','CFO',[4]],
 ['Ex','review','Executive read','Reads the finished file as a senior reader would.','Edits that put the main point first','Before sending','Finance manager',[3,4]],
 ['Tw','house','Tables and workbooks','One format for tables, totals, negatives and sources.','Files that look and read the same','Every file','Finance manager',A],
 ['Ps','house','Presentations','One structure for decks and briefing notes.','Decks in your brand','Every deck','Finance manager',[4]],
 ['Mt','house','Messages and tone','Drafts in a consistent voice, suited to the reader.','Drafts ready to edit and send','Every message','The sender',A],
 ['Fr','house','Finance reference','Policies, roles and definitions in one place.','One answer to each policy question','Every request','Finance manager',A],
 ['Ts','house','Team support','Helps a manager plan workloads and conversations.','Notes for the manager','Every week','Team lead',A]]
 .map(function(s,i){return{no:i+1,sym:s[0],cat:s[1],name:s[2],does:s[3],get:s[4],when:s[5],ok:s[6],flows:s[7]}});
var K={cats:C,list:L,flows:['Order to cash','Purchase to pay','Cash and treasury','Record to report','Plan to perform'],total:C.reduce(function(a,c){return a+c.n},0)};
if(typeof module!=='undefined')module.exports=K;root.SKILLS=K;
})(typeof window!=='undefined'?window:globalThis);
