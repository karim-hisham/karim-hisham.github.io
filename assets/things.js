/* Things on a finance desk: small drawings for the daily work of each function. Original drawings, 48 x 48.
   The colour is printed a little off the line, as on an old cheque.
   THINGS.svg('cheque')        the drawing: lines in currentColor, colour from --tint
   THINGS.svg('cheque','line') lines only, for dark backgrounds
   THINGS.of.treasury          the names that belong to a function
   Works in the browser (window.THINGS) and in node. */
(function(root){
'use strict';
function c(x,y,r){return'M'+(x-r)+' '+y+'a'+r+' '+r+' 0 1 0 '+2*r+' 0a'+r+' '+r+' 0 1 0 '+-2*r+' 0z'}
function dots(xs,ys){var o='';ys.forEach(function(y){xs.forEach(function(x){o+='M'+x+' '+y+'h.01'})});return o}
/* a stack of coins: x of the centre, y of the top coin, number of coins */
function stack(x,y,n){var o='M'+(x-8)+' '+y+'a8 3 0 1 0 16 0a8 3 0 1 0-16 0',i;for(i=1;i<=n;i++)o+='M'+(x-8)+' '+(y+(i-1)*4.500)+'v4.500a8 3 0 0 0 16 0v-4.500';return o}
function body(x,y,n){return'M'+(x-8)+' '+y+'a8 3 0 0 1 16 0v'+n*4.500+'a8 3 0 0 1-16 0z'}
var SHEET='M10 5h20l8 8v30H10z',FOLD='M30 5v8h8';
/* name: [what it is, colour shape, lines] */
var T={
 /* cash and treasury */
 bank:['Bank','M6 19 24 8l18 11v3H6zM6 36h36v5H6z','M6 19 24 8l18 11v3H6z'+c(24,15.5,1.5)+'M11 22v13M19 22v13M29 22v13M37 22v13M8 35.500h32M6 41h36'],
 safe:['Safe','M7 7h34v32H7z','M7 7h34v32H7zM12 39v4M36 39v4'+c(23,23,8.5)+'M23 11.500v3M23 31.500v3M11.500 23h3M23 18.500v9M18.500 23h9M36 16v4M36 26v4'],
 cheque:['Cheque','M4 13h40v23H4z','M4 13h40v23H4zM9 19h11M9 25h17M9 31h8M31 17.500h9v6h-9zM25 32c2-4.500 3 2 5-1s2 1 4-1 2 1 5 0'],
 swift:['SWIFT message','M10 5h28v38H10z','M10 5h28v38H10zM15 11h7M26 11h7M14 20h19l-4-4M34 27H15l4 4M15 37h13'],
 notes:['Banknotes','M5 15h33v19H5z','M5 15h33v19H5zM10 15v-5h33v19h-5'+c(21.5,24.5,5)+'M10 20h1M32 29h1'],
 coins:['Coins',body(15,30,2)+body(33,16,5),stack(15,30,2)+stack(33,16,5)],
 card:['Bank card','M5 12h38v25H5z','M5 12h38v25H5zM5 18h38M10 25h7v6h-7zM29 31h9'],
 token:['Bank token','M15 6h18v28l-9 8-9-8z','M15 6h18v28l-9 8-9-8zM19 11h10v7H19z'+c(24,26,3)+'M24 36h.01'],
 payslips:['Payment run','M5 9h26v15H5z','M5 9h26v15H5zM10 24v5h26V14h-5M15 29v5h26V19h-5M10 15h8M10 19h12'],
 /* order to cash */
 contract:['Signed contract',SHEET,SHEET+FOLD+'M15 18h13M15 23h18M15 28h9M15 37c3-6 4 2 7-1s3 1 5-1 2 1 5 0'],
 van:['Delivery','M3 13h25v21H3zM28 20h9l7 8v6H28z','M3 13h25v21H3zM28 20h9l7 8v6H28z'+c(12,35.5,3.8)+c(35,35.5,3.8)+'M35 24v4h6'],
 invoice:['Sales invoice',SHEET,SHEET+FOLD+'M15 12h8M15 20h18M15 25h18M15 30h18M24 37h9'],
 till:['Card machine','M14 17h20v26H14z','M14 17h20v26H14zM18 17V5l3 2 3-2 3 2 3-2v12M18 21.500h12v6H18z'+dots([19,24,29],[32.5,37.5])],
 receipt:['Receipt','M12 5h24v38l-4-3-4 3-4-3-4 3-4-3-4 3z','M12 5h24v38l-4-3-4 3-4-3-4 3-4-3-4 3zM17 12h14M17 18h8M30 18h1M17 24h8M30 24h1M17 32h14'],
 phone:['Collection call','M13 6l6 9-4 4.500c2 5 5 8 10 10l4.500-4 9 6-3 8C17 41 6 29 7 12z','M13 6l6 9-4 4.500c2 5 5 8 10 10l4.500-4 9 6-3 8C17 41 6 29 7 12zM28 8c6 1 10 5 11 11M28 15c3 .5 4.500 2 5 5'],
 reminder:['Reminder','M5 13h36v25H5z','M5 13h36v25H5zM5 14l18 14 18-14M5 37l13-13M41 37 28 24'],
 /* purchase to pay */
 request:['Purchase request','M9 9h30v34H9z','M9 9h30v34H9zM18 5h12v7H18zM14 20l2 2 4-4M24 21h10M14 29l2 2 4-4M24 30h10M15 38h.01M24 38h10'],
 box:['Delivery received','M6 16l18-8 18 8v20l-18 8-18-8z','M6 16l18-8 18 8v20l-18 8-18-8zM6 16l18 8 18-8M24 24v20M15 12l18 8v8'],
 bill:['Supplier invoice',SHEET,SHEET+FOLD+'M15 21h18M15 26h18M15 31h10M15 38h18M19 2v10a3 3 0 0 1-6 0V5'],
 stamp:['Approval stamp','M9 30h30v8H9z','M9 30h30v8H9zM19 30c0-6-3-8-3-13a8 8 0 0 1 16 0c0 5-3 7-3 13M7 43h34'],
 scan:['Scanner','M5 22h38v14H5z','M5 22h38v14H5zM12 22V6h24v16M17 12h14M17 17h14M12 36v5h24v-5M36 27h2'],
 /* record to report */
 ledger:['Ledger','M5 10c7-2 13-1 19 3 6-4 12-5 19-3v28c-7-2-13-1-19 3-6-4-12-5-19-3z','M5 10c7-2 13-1 19 3 6-4 12-5 19-3v28c-7-2-13-1-19 3-6-4-12-5-19-3zM24 13v28M10 18c4-.7 7 0 9 1M10 24c4-.7 7 0 9 1M10 30c4-.7 7 0 9 1M29 19c2-1 5-1.700 9-1M29 25c2-1 5-1.700 9-1M29 31c2-1 5-1.700 9-1'],
 calculator:['Calculator','M11 5h26v38H11z','M11 5h26v38H11zM16 10h16v7H16z'+dots([17,24,31],[24,30.5,37])],
 taccount:['Journal entry','M6 7h36v34H6z','M6 7h36v34H6zM11 15h26M24 15v21M14 21h6M14 27h4M28 21h6M30 27h4M28 33h6'],
 calendar:['Closing calendar','M6 10h36v32H6z','M6 10h36v32H6zM6 19h36M15 6v8M33 6v8M17 30l5 5 10-10'],
 match:['Reconciliation','M4 8h17v32H4zM27 8h17v32H27z','M4 8h17v32H4zM27 8h17v32H27zM8 14h8M8 33h8M32 14h8M32 33h8M17 21.500h14M17 26.500h14'],
 lock:['Period locked','M9 21h30v21H9z','M9 21h30v21H9zM16 21v-6a8 8 0 0 1 16 0v6'+c(24,29.5,2.5)+'M24 32v4'],
 binder:['Audit file','M8 6h17v36H8zM25 6h14v36H25z','M8 6h17v36H8zM25 6h14v36H25zM12 11h9v9h-9zM29 11h6v9h-6z'+c(16.5,33,3)+c(32,33,3)],
 /* plan to perform */
 budget:['Budget sheet','M6 8h36v8H6zM6 16h11v24H6z','M6 8h36v32H6zM6 16h36M6 24h36M6 32h36M17 8v32M29.500 8v32'],
 sticky:['Notes','M7 7h26v20l-7 7H7z','M7 7h26v20l-7 7H7zM33 27h-7v7M12 14h15M12 20h9M38 13h4v29H16v-3'],
 forecast:['Forecast','M9 9h30v22H9z','M9 9h30v22H9zM4 37h40l-4 4H8zM14 26l6-6 5 4 9-9M28 15h6v6'],
 board:['Board pack','M12 6h27v36H12z','M12 6h27v36H12zM8 12h7M8 19h7M8 26h7M8 33h7M20 34v-6M26.500 34V22M33 34V15'],
 payslip:['Payslip','M6 10h36v28H6z','M6 10h36v28H6z'+c(16,20,3.8)+'M10 32c0-7 12-7 12 0M27 18h10M27 24h10M27 30h6'],
 /* tax and compliance, strategy */
 taxform:['Tax return',SHEET,SHEET+FOLD+'M15 13h8M18 36l11-15'+c(18.5,23,2.5)+c(28.5,34,2.5)],
 einvoice:['E-invoice',SHEET,SHEET+FOLD+'M15 13h7v7h-7zM15 25h7v7h-7zM27 20h6v6h-6zM27 31h2M33 31v.01M27 36h6M15 37h7'],
 seal:['Audit report',c(24,18,12),c(24,18,12)+'M17 28l-4 15 7-3 4 4 4-4 7 3-4-15M18.500 18l4 4 7.500-8'],
 pin:['New market','M24 43C14 31 11 25 11 18a13 13 0 0 1 26 0c0 7-3 13-13 25z','M24 43C14 31 11 25 11 18a13 13 0 0 1 26 0c0 7-3 13-13 25z'+c(24,18,5)],
 bell:['Listing bell','M11 33c4-4 4-8 4-13a9 9 0 0 1 18 0c0 5 0 9 4 13z','M11 33c4-4 4-8 4-13a9 9 0 0 1 18 0c0 5 0 9 4 13zM24 6v5M20 37a4 4 0 0 0 8 0M9 13 5 9M39 13l4-4'],
 pen:['Signed offer','M7 41l4-13L32 7l9 9-21 21z','M7 41l4-13L32 7l9 9-21 21zM27 12l9 9M11 28l9 9M7 41l7-7']};
var A={T:T,
 of:{treasury:['bank','safe','cheque','swift','notes','coins','card','token','payslips'],
  cash:['contract','van','invoice','till','receipt','phone','reminder'],
  pay:['request','box','bill','scan','stamp','payslips','cheque'],
  record:['taccount','match','calculator','ledger','calendar','lock','binder'],
  plan:['budget','payslip','sticky','forecast','board'],
  tax:['taxform','einvoice','seal','binder'],strategy:['pin','pen','board','bell']},
 name:function(k){return T[k][0]},
 /* a small paper receipt of 18.4, the one that travels through the slides */
 paper:function(){return'<svg class="paper" viewBox="0 0 72 100" aria-hidden="true"><path class="pp" d="M4 3h64v91l-8-6-8 6-8-6-8 6-8-6-8 6-8-6-8 6z"/><path class="pl" d="M15 17h30M15 28h16M45 28h12M15 38h21M49 38h8"/><path class="pd" d="M14 49h44"/><text x="36" y="74" text-anchor="middle">18.4</text></svg>'},
 svg:function(k,how){var t=T[k];if(!t)throw Error('No drawing called '+k);
  return'<svg class="thing '+k+'" viewBox="0 0 48 48" aria-hidden="true">'+(how==='line'?'':'<path class="tint" d="'+t[1]+'" transform="translate(2.200 2.200)" fill="var(--tint,#ead7a6)"/>')+'<path class="ink" d="'+t[2]+'" fill="none" stroke="currentColor" stroke-width="var(--thing-w,2)" stroke-linecap="round" stroke-linejoin="round"/></svg>'}};
if(typeof module!=='undefined'&&module.exports)module.exports=A;else root.THINGS=A;
})(typeof window!=='undefined'?window:this);
