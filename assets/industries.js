/* Standard process and close lines by industry, used by showroom.html */
(function(root){
var IND={
 estate:{n:'Commercial real estate',
  need:'Fee revenue recorded when the work is delivered, and an audit file that supports it.',
  cap:['Project and job ledgers','Timesheets and fee schedules'],clo:['Work in progress and fee accruals','Recharges between entities','Statutory audit file'],
  rep:['Fee revenue by service line','Utilisation','Debtor days'],pla:['Pipeline by service line','Headcount'],aut:['Executive reporting layer','Reminders for late timesheets'],
  st:{1:'Timesheets and project costs by job',2:'Fee accruals by stage of completion',3:'Recharges agreed between entities',5:'Work in progress and debtor days'}},
 saas:{n:'Software and SaaS',
  need:'Recurring revenue, deferred revenue and commissions that agree with the billing system.',
  cap:['Billing platform and CRM','Payment gateways'],clo:['Deferred revenue schedule','Billing tied to the ledger','Commissions and contract costs'],
  rep:['Recurring revenue and net retention','Churn and payback','Cash runway'],pla:['Subscriptions and churn','Hiring plan'],aut:['Request tracker and status','Bank line matching'],
  st:{1:'Billing extract and plan changes',2:'Revenue released from deferred balances',3:'Billing platform, CRM and ledger agree',5:'Recurring revenue and retention'}},
 media:{n:'Media and agencies',
  need:'Net revenue shown separately from client media spend, for each company.',
  cap:['Media buying and billing platform','Consolidation platform'],clo:['Gross to net revenue','Pass-through media costs','Multi-entity consolidation'],
  rep:['Net revenue and billings','Client profitability','Working capital'],pla:['Retainers and campaign pipeline','Revenue by client'],aut:['Consolidation runs','Revenue routines'],
  st:{1:'Media billings and supplier invoices',2:'Gross to net revenue by client',3:'Balances between entities eliminated',5:'Net revenue and client margin'}},
 goods:{n:'Consumer goods',
  need:'Stock by age and expiry date, with its cost, for each warehouse.',
  cap:['ERP across plants and warehouses','Stock and batch data'],clo:['Stock valuation','Aging and expiry provisions','Trade spend accruals'],
  rep:['Stock days','Write-off rate','Cost per case'],pla:['Volume, price and mix','Commodity costs'],aut:['Aging and expiry refresh','Linked data models'],
  st:{1:'Stock counts and batch dates',2:'Expiry provision and trade spend',3:'Counted stock tied to the ledger',5:'Stock days and write-off rate'}},
 telecom:{n:'Telecom',
  need:'Leases under IFRS 16 and high-volume revenue, without manual schedules.',
  cap:['Billing systems','Lease register for sites'],clo:['Lease schedules','Digital service revenue','Asset capitalisation'],
  rep:['Revenue per user','Lease liability','Capital spending'],pla:['Subscribers and revenue per user','Capital spending'],aut:['Lease calculations','Reconciliation templates'],
  st:{1:'Lease changes and usage records',2:'Lease depreciation and interest',3:'Digital service revenue to billing',5:'Revenue per user and lease liability'}}
};
/* the five stages: key in IND, name, and the lines that apply to every finance team */
var STEP=[['cap','Capture',['Bank statements and payroll']],['clo','Close',['Accruals, prepayments, assets','Balance sheet reconciliations']],['rep','Report',['P&L, balance sheet, cash flow']],['pla','Plan',['Budget and rolling forecast']],['aut','Automate',['Written guides for each step']]];
var CLOSE=[['Cut-off','Agree which deliveries and invoices belong to this month.',['Cut-off notice sent','Deliveries and work confirmed']],
 ['Collect','Collect every source before posting starts.',['Bank statements','Invoices, credit notes and payroll']],
 ['Record','Record the revenue and the cost of the month.',['Accruals and prepayments','Depreciation and standing entries']],
 ['Reconcile','Agree each balance with its support.',['Bank, receivables and payables','Open differences explained']],
 ['Review','A second person checks the result.',['Movements against last month','Trial balance signed off']],
 ['Report','Send the reports to management and lock the month.',['Management pack issued','Period locked']]];
var X={IND:IND,STEP:STEP,CLOSE:CLOSE};
if(typeof module!=='undefined')module.exports=X;else root.INDUSTRY=X;
})(this);
