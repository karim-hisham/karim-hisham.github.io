/* The closing calendar: a generic sequence used by many finance teams, written for this site. No company's own plan.
   CLOSE.tracks six names   CLOSE.plans.month | quarter | year = {name, unit:'Working day'|'Week', n, steps:[{track,day,end,short,full,who,ai,paper}]}
   ai = what AI prepares for that step ('' when people do it alone)   paper = the document the step leaves behind
   CLOSE.at(plan, day) -> {steps:[... + state:'done'|'review'|'wait'], done, review, wait, total, ai}  (ai = finished steps AI prepared) */
(function(root){
'use strict';
var TR=['Cash and bank','Receivables','Payables','Assets and leases','Payroll and taxes','Review and report'];
var M=[
 [0,1,'Statements','Import the bank statements','Treasurer','Collects the files and flags a missing account','Statement list'],
 [0,1,'Matching','Match receipts and payments','Treasurer','Proposes a match for each bank line','Matched lines'],
 [0,2,'Reconcile','Reconcile every bank account','Accountant','Prepares the reconciliation','Bank reconciliation'],
 [0,3,'Sign off','Sign off the cash balance','Controller','','Signed balance'],
 [1,1,'Cut-off','Cut off sales invoices','Receivables accountant','Lists deliveries without an invoice','Cut-off list'],
 [1,2,'Receipts','Apply receipts to invoices','Receivables accountant','Proposes the invoice for each receipt','Receipt list'],
 [1,3,'Aging review','Review the aging and the disputes','Controller','Drafts the aging note','Aging report'],
 [1,4,'Control a/c','Agree the ledger to the control account','Receivables accountant','Compares both and lists the differences','Control account'],
 [2,1,'Invoices','Post supplier invoices','Payables accountant','Captures the invoice data','Invoice register'],
 [2,2,'Cut-off','Check for invoices after cut-off','Payables accountant','Searches later bills for this month','Cut-off list'],
 [2,3,'Statements','Match supplier statements','Payables accountant','Compares statement and ledger','Supplier statements'],
 [2,4,'Accruals','Post and review accruals','Controller','Drafts accruals from orders and contracts','Accrual schedule'],
 [3,2,'Additions','Post additions and disposals','Accountant','','Asset register'],
 [3,3,'Depreciation','Run depreciation','Accountant','Recalculates the charge','Depreciation schedule'],
 [3,4,'Leases','Update the lease schedule','Accountant','Reads new contracts for dates and amounts','Lease schedule'],
 [4,1,'Payroll','Post the payroll','Payroll accountant','','Payroll entry'],
 [4,2,'Control a/c','Reconcile the payroll control account','Payroll accountant','','Payroll reconciliation'],
 [4,4,'Taxes','Reconcile the tax accounts','Tax accountant','Ties the tax accounts to the invoices','Tax reconciliation'],
 [4,5,'Tax review','Review the tax return','Controller','Checks the return against the ledger','Draft tax return'],
 [5,4,'Balances','Review the balance sheet','Controller','Flags balances without support','Balance review'],
 [5,5,'P&L review','Review the profit and loss','Finance manager','Drafts a note for each variance','Variance notes'],
 [5,5,'Cash plan','Update the 13-week cash forecast','Treasurer','Refreshes the forecast','Cash forecast'],
 [5,6,'Board page','Prepare the board page','Finance manager','Drafts the summary','Board page'],
 [5,6,'Lock period','Sign off and lock the period','Finance manager','','Signed close']];
var Q=M.slice(0,22).concat([
 [0,6,'Loan tests','Test the loan covenants','Treasurer','Calculates each ratio from the ledger','Covenant sheet'],
 [1,6,'Allowance','Review the credit loss allowance','Controller','Updates the payment history','Allowance calculation'],
 [2,6,'Group balances','Agree balances between group companies','Accountant','Compares both sides and lists the differences','Intercompany agreement'],
 [3,6,'Impairment','Check for signs of impairment','Controller','','Impairment note'],
 [4,7,'VAT return','Prepare the quarterly VAT return','Tax accountant','Builds the return from the invoices','VAT return'],
 [5,7,'Forecast','Update the full-year forecast','FP&A manager','Refreshes the drivers','Forecast version'],
 [5,8,'Departments','Review results with each department','FP&A manager','Drafts the department notes','Department pages'],
 [5,9,'Board pack','Prepare the board pack','Finance manager','Drafts the summary','Board pack'],
 [5,10,'Lock quarter','Sign off and lock the quarter','CFO','','Signed quarter']]);
var Y=[
 [0,1,'Confirmations','Request bank confirmations','Treasurer','Prepares the request letters','Bank confirmations'],
 [0,3,'Replies','Tie the replies to the ledger','Accountant','Compares each reply with the ledger','Bank schedule'],
 [1,1,'Confirmations','Request customer confirmations','Receivables accountant','Prepares the letters','Customer confirmations'],
 [1,3,'Allowance','Finalise the credit loss allowance','Controller','Updates the payment history','Allowance calculation'],
 [2,2,'Statements','Reconcile supplier statements','Payables accountant','Compares statement and ledger','Supplier schedule'],
 [2,3,'Accruals','Complete accruals and commitments','Controller','Searches contracts and later bills','Accrual schedule'],
 [3,1,'Counts','Count stock and fixed assets','Operations','','Signed count sheets'],
 [3,3,'Leases','Finalise leases and impairment','Accountant','Recalculates the lease schedule','Lease note'],
 [4,2,'Benefits','Calculate end of service and leave','Payroll accountant','','Benefits schedule'],
 [4,4,'Tax','Compute corporate tax or zakat','Tax accountant','Drafts the computation','Tax computation'],
 [4,12,'Tax file','Prepare the annual tax return','Tax accountant','Ties the return to the accounts','Tax return'],
 [5,2,'Trial balance','Close the year-end trial balance','Controller','Flags unusual movements','Trial balance'],
 [5,4,'Accounts','Draft the financial statements and notes','Finance manager','Fills the notes from the schedules','Draft accounts'],
 [5,5,'Audit requests','Answer the auditor’s requests','Controller','Finds the support and tracks each request','Request list',8],
 [5,9,'Adjustments','Agree the audit adjustments','Finance manager','','Adjustment list'],
 [5,10,'Approval','Approve the financial statements','CFO','','Approved accounts'],
 [5,11,'Signature','Receive the signed audit report','Auditor','','Audit report'],
 [5,12,'Filing','File the accounts','Finance manager','Checks the filing list','Filing receipt']];
var row=function(s,i){return{i:i,track:s[0],day:s[1],end:s[7]||s[1],short:s[2],full:s[3],who:s[4],ai:s[5],paper:s[6]}};
var C={tracks:TR,plans:{month:{name:'Month end',unit:'Working day',n:6,steps:M.map(row)},quarter:{name:'Quarter end',unit:'Working day',n:10,steps:Q.map(row)},year:{name:'Year end',unit:'Week',n:12,steps:Y.map(row)}},
 at:function(p,day){var o={done:0,review:0,wait:0,ai:0};o.steps=C.plans[p].steps.map(function(s){var st=s.end<day?'done':s.day<=day?'review':'wait';o[st]++;if(st==='done'&&s.ai)o.ai++;return Object.assign({},s,{state:st})});o.total=o.steps.length;return o}};
if(typeof module!=='undefined')module.exports=C;root.CLOSE=C;
})(typeof window!=='undefined'?window:globalThis);
