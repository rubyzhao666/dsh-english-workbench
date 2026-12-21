// src/lib/engine/text.ts
var uid = (prefix = "id") => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
var splitSentences = (text) => {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return [];
  const parts = cleaned.match(/[^.!?]+(?:[.!?]+["”’)]*|$)/g) ?? [cleaned];
  return parts.map((s) => s.trim()).filter((s) => s.length > 1);
};
var splitParagraphs = (text) => text.split(/\n{1,}/).map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean);
var tokenize = (text) => (text.match(/[A-Za-z][A-Za-z'’-]*/g) ?? []).map((w) => w.replace(/[’']s$/, "").toLowerCase());
var countWords = (text) => tokenize(text).length;
var STOP_WORD_LIST = "a an the and or but if while of to in on at for with from by as is are was were be been being it its this that these those he she they them his her their we our you your i me my not no nor do does did done have has had having will would can could should may might must shall than then there here about into over after before between during without within across through per up down out off again more most much many such same so very just also only both each few other some any own what which when where who whom whose why how whether because although though however therefore thus less least lot even still yet already always often sometimes usually never almost quite rather really perhaps maybe around another every either neither";
var STOPWORDS = new Set(STOP_WORD_LIST.split(" "));
var contentWords = (text) => tokenize(text).filter((w) => w.length > 2 && !STOPWORDS.has(w));
var clamp = (n, min, max) => Math.min(max, Math.max(min, n));
var termCoverage = (answer, terms) => {
  if (!terms.length) return 0;
  const answerStems = new Set(contentWords(answer).map((w) => w.replace(/(ing|ed|es|s|ly)$/, "")));
  let hit = 0;
  for (const t of terms) {
    const stem = t.replace(/(ing|ed|es|s|ly)$/, "");
    if (answerStems.has(stem)) hit++;
  }
  return hit / terms.length;
};

// src/lib/engine/dictionary.ts
var RAW = [
  "margin: \u02C8m\u0251\u02D0d\u0292\u026An | n. | \u5229\u6DA6\u7387\uFF1B\u5DEE\u989D | the difference between revenue and cost, often a measure of profitability | thin margin; gross margin; protect margins | Resale platforms compete on thin margins, so volume is everything. | \u7ECF\u8425",
  "retention: r\u026A\u02C8ten\u0283n | n. | \u7559\u5B58\uFF1B\u4FDD\u7559 | the ability to keep customers or employees over time | customer retention; retention rate; improve retention | Brands now treat support as a retention tool, not a cost centre. | \u7ECF\u8425",
  "in-house: \u02CC\u026An \u02C8ha\u028As | adj./adv. | \u516C\u53F8\u5185\u90E8\u7684 | done by a company\u2019s own staff rather than outsourced | in-house team; move work in-house; in-house counsel | They brought logistics in-house to shorten delivery times. | \u7ECF\u8425",
  "outsource: \u02C8a\u028Ats\u0254\u02D0s | v. | \u5916\u5305 | to have work done by an outside supplier | outsource support; outsource to a vendor; fully outsourced | Outsourcing saved money, but the quality of replies collapsed. | \u7ECF\u8425",
  "churn: t\u0283\u025C\u02D0n | n./v. | \u5BA2\u6237\u6D41\u5931 | the rate at which customers stop doing business with you | reduce churn; churn rate; high churn | A two-point drop in churn paid for the entire support team. | \u7ECF\u8425",
  "leverage: \u02C8li\u02D0v\u0259r\u026Ad\u0292 | v./n. | \u5229\u7528\uFF08\u8D44\u6E90\uFF09\uFF1B\u6760\u6746 | to use something you already have to get an advantage | leverage data; leverage existing channels; leverage our network | We can leverage the same warehouse for both markets. | \u7ECF\u8425",
  "credible: \u02C8kred\u0259bl | adj. | \u53EF\u4FE1\u7684 | able to be believed or trusted | credible source; credible claim; remain credible | Without a track record, a new supplier is rarely credible to buyers. | \u6C9F\u901A",
  "compliance: k\u0259m\u02C8pla\u026A\u0259ns | n. | \u5408\u89C4 | the act of following rules and laws | regulatory compliance; compliance cost; ensure compliance | Tax compliance differs sharply between the two markets. | \u7ECF\u8425",
  "friction: \u02C8fr\u026Ak\u0283n | n. | \u6469\u64E6\uFF1B\u963B\u529B | anything that makes a process slower or harder | reduce friction; checkout friction; points of friction | Most cart abandonment comes from small points of friction. | \u4EA7\u54C1",
  "iterate: \u02C8\u026At\u0259re\u026At | v. | \u8FED\u4EE3 | to repeat a process with improvements each time | iterate quickly; iterate on a design; fast iteration | The team iterates on the listing page every week. | \u4EA7\u54C1",
  "trade-off: \u02C8tre\u026Ad \u0252f | n. | \u6743\u8861 | a balance between two desirable things you cannot fully have | accept a trade-off; a trade-off between speed and cost | Faster shipping is a trade-off, not a free upgrade. | \u7ECF\u8425",
  "benchmark: \u02C8bent\u0283m\u0251\u02D0k | n./v. | \u57FA\u51C6\uFF1B\u5BF9\u6807 | a standard used to compare performance | set a benchmark; benchmark against competitors | We benchmarked our reply time against three rivals. | \u7ECF\u8425",
  "sustain: s\u0259\u02C8ste\u026An | v. | \u7EF4\u6301 | to keep something going over a period of time | sustain growth; sustain attention; sustainable | Can the resale market sustain this level of growth? | \u901A\u7528",
  "volatile: \u02C8v\u0252l\u0259ta\u026Al | adj. | \u6CE2\u52A8\u5927\u7684 | changing suddenly and unpredictably | volatile demand; volatile prices; volatile market | Demand for seasonal goods is famously volatile. | \u7ECF\u8425",
  "fragile: \u02C8fr\xE6d\u0292a\u026Al | adj. | \u8106\u5F31\u7684 | easily damaged or broken | fragile supply chain; fragile confidence | A single port closure exposed how fragile the chain was. | \u901A\u7528",
  "redundant: r\u026A\u02C8d\u028Cnd\u0259nt | adj. | \u591A\u4F59\u7684\uFF1B\u88AB\u88C1\u7684 | no longer needed, or (of a job) no longer existing | make a role redundant; redundant steps | Two approval steps were redundant and slowed everything down. | \u7ECF\u8425",
  "mitigate: \u02C8m\u026At\u026A\u0261e\u026At | v. | \u7F13\u89E3 | to make something bad less severe | mitigate risk; mitigate the impact; mitigation plan | Deposits help mitigate the risk of a cancelled order. | \u7ECF\u8425",
  "procurement: pr\u0259\u02C8kj\u028A\u0259m\u0259nt | n. | \u91C7\u8D2D | the process of buying supplies for an organisation | procurement team; procurement process | Procurement now asks suppliers for carbon data. | \u7ECF\u8425",
  "diligence: \u02C8d\u026Al\u026Ad\u0292\u0259ns | n. | \u5C3D\u804C\u8C03\u67E5\uFF1B\u52E4\u52C9 | careful work and attention to detail | due diligence; exercise diligence | Due diligence turned up two unpaid suppliers. | \u7ECF\u8425",
  "contingent: k\u0259n\u02C8t\u026And\u0292\u0259nt | adj. | \u89C6\u60C5\u51B5\u800C\u5B9A\u7684 | depending on something else happening | contingent on approval; contingent liability | Final pricing is contingent on order volume. | \u5546\u52A1",
  "discretion: d\u026A\u02C8skre\u0283n | n. | \u81EA\u4E3B\u51B3\u5B9A\u6743 | the freedom to decide something yourself | at your discretion; exercise discretion | Discounts above five percent are at the manager\u2019s discretion. | \u5546\u52A1",
  "retainer: r\u026A\u02C8te\u026An\u0259 | n. | \u9884\u4ED8\u8D39\u670D\u52A1\u8D39 | a fee paid in advance to keep a service available | monthly retainer; retainer agreement | We work on a monthly retainer rather than per project. | \u5546\u52A1",
  "ambiguous: \xE6m\u02C8b\u026A\u0261ju\u0259s | adj. | \u542B\u7CCA\u7684 | having more than one possible meaning | ambiguous term; ambiguous feedback | The contract language was ambiguous about delivery dates. | \u6C9F\u901A",
  "articulate: \u0251\u02D0\u02C8t\u026Akjule\u026At | v. | \u6E05\u6670\u8868\u8FBE | to express an idea clearly | articulate a vision; articulate concerns | She articulated the trade-off better than anyone in the room. | \u6C9F\u901A",
  "concise: k\u0259n\u02C8sa\u026As | adj. | \u7B80\u6D01\u7684 | short and clear, without unnecessary words | concise reply; keep it concise | Buyers prefer a concise quote over a long brochure. | \u6C9F\u901A",
  "nuance: \u02C8nju\u02D0\u0251\u02D0ns | n. | \u7EC6\u5FAE\u5DEE\u522B | a small but important difference | subtle nuance; capture the nuance | Machine translation still misses the nuance of a polite refusal. | \u6C9F\u901A",
  "hedge: hed\u0292 | v. | \u7559\u6709\u4F59\u5730\u5730\u8BF4 | to avoid committing yourself too strongly | hedge your answer; hedged language | Good negotiators hedge without sounding evasive. | \u5546\u52A1",
  "concede: k\u0259n\u02C8si\u02D0d | v. | \u8BA9\u6B65 | to admit or give up something in an argument | concede a point; concede on price | We conceded on the warranty but held the price. | \u5546\u52A1",
  "counterpart: \u02C8ka\u028Ant\u0259p\u0251\u02D0t | n. | \u5BF9\u7B49\u7684\u4EBA\u6216\u7269 | a person or thing with the same role elsewhere | local counterpart; my counterpart in Berlin | I will introduce you to my counterpart on the logistics side. | \u5546\u52A1",
  "feasible: \u02C8fi\u02D0z\u0259bl | adj. | \u53EF\u884C\u7684 | possible to do successfully | feasible timeline; technically feasible | Is a ten-day lead time feasible in December? | \u5546\u52A1",
  "unprecedented: \u028Cn\u02C8pres\u026Adent\u026Ad | adj. | \u524D\u6240\u672A\u6709\u7684 | never having happened before | unprecedented demand; unprecedented scale | The platform saw unprecedented traffic on Black Friday. | \u901A\u7528",
  "consolidate: k\u0259n\u02C8s\u0252l\u026Ade\u026At | v. | \u6574\u5408 | to combine things into one | consolidate suppliers; consolidate shipments | Consolidating shipments cut freight costs by a fifth. | \u7ECF\u8425",
  "attribute: \u0259\u02C8tr\u026Abju\u02D0t | v. | \u5F52\u56E0\u4E8E | to say that something is caused by something else | attribute growth to; attribute a decline to | Analysts attribute the surge to delayed returns. | \u901A\u7528",
  "resilient: r\u026A\u02C8z\u026Ali\u0259nt | adj. | \u6709\u97E7\u6027\u7684 | able to recover quickly from difficulty | resilient supply chain; resilient team | Smaller suppliers proved more resilient than expected. | \u901A\u7528",
  "bottleneck: \u02C8b\u0252tlnek | n. | \u74F6\u9888 | a point that slows a process down | clear a bottleneck; production bottleneck | Returns processing is the real bottleneck. | \u7ECF\u8425",
  "incentive: \u026An\u02C8sent\u026Av | n. | \u6FC0\u52B1 | something that encourages an action | financial incentive; incentive scheme | Buyers have little incentive to return items early. | \u7ECF\u8425",
  "transparent: tr\xE6ns\u02C8p\xE6r\u0259nt | adj. | \u900F\u660E\u7684 | open and easy to understand | transparent pricing; transparent process | Transparent pricing shortens the first sales call. | \u6C9F\u901A",
  "proactive: \u02CCpr\u0259\u028A\u02C8\xE6kt\u026Av | adj. | \u4E3B\u52A8\u7684 | acting before a problem appears | proactive support; proactive communication | Proactive updates prevent most escalations. | \u6C9F\u901A",
  "escalate: \u02C8esk\u0259le\u026At | v. | \u5347\u7EA7\uFF08\u95EE\u9898\uFF09 | to refer an issue to someone more senior | escalate a ticket; escalate to management | If the client is unhappy, escalate within the hour. | \u5BA2\u670D",
  "reconcile: \u02C8rek\u0259nsa\u026Al | v. | \u6838\u5BF9\uFF1B\u8C03\u548C | to make two things agree | reconcile accounts; reconcile expectations | We need to reconcile the invoice with the purchase order. | \u7ECF\u8425",
  "turnaround: \u02C8t\u025C\u02D0n\u0259ra\u028And | n. | \u5468\u8F6C\u65F6\u95F4\uFF1B\u626D\u8F6C | the time taken to complete something, or a recovery | quick turnaround; turnaround time | Our standard turnaround is three business days. | \u5546\u52A1",
  "stipulate: \u02C8st\u026Apjule\u026At | v. | \u660E\u786E\u89C4\u5B9A | to state clearly as a requirement | the contract stipulates; as stipulated | The contract stipulates payment within thirty days. | \u5546\u52A1",
  "liability: \u02CCla\u026A\u0259\u02C8b\u026Al\u0259ti | n. | \u8D23\u4EFB\uFF1B\u8D1F\u503A | legal responsibility, or money owed | limit liability; liability clause | The liability cap is the part clients always negotiate. | \u5546\u52A1",
  "warranty: \u02C8w\u0252r\u0259nti | n. | \u4FDD\u4FEE | a promise to repair or replace a product | one-year warranty; warranty claim | A twelve-month warranty is standard in this category. | \u5546\u52A1",
  "inventory: \u02C8\u026Anv\u0259ntri | n. | \u5E93\u5B58 | the goods a business holds | inventory turnover; excess inventory | Slow inventory is the fastest way to burn cash. | \u7ECF\u8425",
  "diversify: da\u026A\u02C8v\u025C\u02D0s\u026Afa\u026A | v. | \u591A\u5143\u5316 | to develop a wider range of products or markets | diversify revenue; diversify suppliers | They diversified into office furniture last year. | \u7ECF\u8425",
  "ecosystem: \u02C8i\u02D0k\u0259\u028As\u026Ast\u0259m | n. | \u751F\u6001\u4F53\u7CFB | a network of connected organisations | platform ecosystem; partner ecosystem | Each platform is building its own logistics ecosystem. | \u79D1\u6280",
  "algorithm: \u02C8\xE6l\u0261\u0259r\u026A\xF0\u0259m | n. | \u7B97\u6CD5 | a set of rules a computer follows | ranking algorithm; recommendation algorithm | The ranking algorithm favours listings with reviews. | \u79D1\u6280",
  "automate: \u02C8\u0254\u02D0t\u0259me\u026At | v. | \u81EA\u52A8\u5316 | to make a process work by machine | automate replies; automate reporting | We automated the first reply but kept refunds manual. | \u79D1\u6280",
  "frictionless: \u02C8fr\u026Ak\u0283nl\u0259s | adj. | \u65E0\u6469\u64E6\u7684\uFF1B\u987A\u7545\u7684 | happening without effort or difficulty | frictionless checkout; frictionless onboarding | Frictionless returns are expensive but they build trust. | \u79D1\u6280",
  "prototype: \u02C8pr\u0259\u028At\u0259ta\u026Ap | n. | \u539F\u578B | an early model used for testing | build a prototype; prototype stage | The prototype tested well with repeat buyers. | \u4EA7\u54C1",
  "roadmap: \u02C8r\u0259\u028Adm\xE6p | n. | \u8DEF\u7EBF\u56FE | a plan of what will be done and when | product roadmap; roadmap review | The roadmap slipped by a quarter. | \u4EA7\u54C1",
  "retrofit: \u02C8retr\u0259\u028Af\u026At | v. | \u6539\u9020\uFF08\u65E7\u8BBE\u5907\uFF09 | to add new parts to something already built | retrofit warehouses; retrofit a system | Retrofitting older warehouses cost more than new builds. | \u7ECF\u8425",
  "underpin: \u02CC\u028Cnd\u0259\u02C8p\u026An | v. | \u652F\u6491 | to support the basis of something | underpin growth; underpin a claim | Reliable data underpins every pricing decision. | \u901A\u7528",
  "perceive: p\u0259\u02C8si\u02D0v | v. | \u611F\u77E5\uFF1B\u8BA4\u4E3A | to notice or think of in a particular way | perceive as; perceived value | Buyers perceive slower shipping as lower quality. | \u901A\u7528",
  "deteriorate: d\u026A\u02C8t\u026A\u0259ri\u0259re\u026At | v. | \u6076\u5316 | to become worse | service deteriorated; deteriorate sharply | Reply quality deteriorated once volume doubled. | \u901A\u7528",
  "scrutiny: \u02C8skru\u02D0t\u0259ni | n. | \u5BA1\u67E5 | careful examination | public scrutiny; under scrutiny | Costs came under scrutiny after the funding round. | \u901A\u7528",
  "consensus: k\u0259n\u02C8sens\u0259s | n. | \u5171\u8BC6 | general agreement | reach consensus; broad consensus | There is no consensus on how to price returns. | \u6C9F\u901A",
  "advocate: \u02C8\xE6dv\u0259ke\u026At | v. | \u4E3B\u5F20\uFF1B\u5021\u5BFC | to publicly support an idea | advocate for; strong advocate | Operators advocate charging for returns. | \u6C9F\u901A",
  "reluctant: r\u026A\u02C8l\u028Ckt\u0259nt | adj. | \u4E0D\u60C5\u613F\u7684 | unwilling to do something | reluctant to commit; reluctant buyer | Clients are reluctant to lock in annual contracts. | \u6C9F\u901A",
  "accountable: \u0259\u02C8ka\u028Ant\u0259bl | adj. | \u8D1F\u8D23\u4EFB\u7684 | responsible and expected to explain decisions | accountable for; hold accountable | One owner should be accountable for each account. | \u5546\u52A1",
  "streamline: \u02C8stri\u02D0mla\u026An | v. | \u7CBE\u7B80 | to make a process simpler and more efficient | streamline operations; streamline approval | We streamlined onboarding from nine steps to four. | \u7ECF\u8425",
  "scalable: \u02C8ske\u026Al\u0259bl | adj. | \u53EF\u89C4\u6A21\u5316\u7684 | able to grow without breaking | scalable model; scalable process | Manual quality checks are not scalable beyond ten markets. | \u7ECF\u8425",
  "prospect: \u02C8pr\u0252spekt | n. | \u6F5C\u5728\u5BA2\u6237\uFF1B\u524D\u666F | a possible future customer, or likely future | qualified prospect; sales prospect | A prospect who asks about lead time is close to buying. | \u9500\u552E",
  "pitch: p\u026At\u0283 | n./v. | \u63A8\u9500\u9648\u8FF0 | a short persuasive presentation | sales pitch; pitch a proposal | Keep the pitch under ten minutes. | \u9500\u552E",
  "quote: kw\u0259\u028At | n./v. | \u62A5\u4EF7 | a stated price for a job | send a quote; request a quote; quote a price | I can quote a fixed price once I know the volume. | \u5546\u52A1",
  "invoice: \u02C8\u026Anv\u0254\u026As | n. | \u53D1\u7968 | a document requesting payment | issue an invoice; invoice date | We issue the invoice on dispatch, not on order. | \u5546\u52A1",
  "deposit: d\u026A\u02C8p\u0252z\u026At | n. | \u5B9A\u91D1 | money paid in advance | pay a deposit; refundable deposit | A thirty percent deposit is standard for custom work. | \u5546\u52A1",
  "lead time: \u02C8li\u02D0d ta\u026Am | n. | \u4EA4\u4ED8\u5468\u671F | the time between order and delivery | shorten lead time; ten-day lead time | Our lead time doubles in peak season. | \u5546\u52A1",
  "deadline: \u02C8dedla\u026An | n. | \u622A\u6B62\u65E5\u671F | the latest time something must be finished | meet a deadline; tight deadline; miss a deadline | We can meet the deadline if the artwork arrives by Friday. | \u5546\u52A1",
  "milestone: \u02C8ma\u026Alst\u0259\u028An | n. | \u91CC\u7A0B\u7891 | an important stage in a project | reach a milestone; payment milestone | Payment is tied to three delivery milestones. | \u5546\u52A1",
  "scope: sk\u0259\u028Ap | n. | \u8303\u56F4 | the extent of what is included | scope of work; out of scope; scope creep | Anything beyond the scope of work is quoted separately. | \u5546\u52A1",
  "revision: r\u026A\u02C8v\u026A\u0292n | n. | \u4FEE\u6539 | a change made to improve something | two rounds of revisions; minor revision | The quote includes two rounds of revisions. | \u5546\u52A1",
  "specification: \u02CCspes\u026Af\u026A\u02C8ke\u026A\u0283n | n. | \u89C4\u683C\u8BF4\u660E | a detailed description of requirements | technical specification; meet specifications | Please confirm the specification before we cut the first sample. | \u5546\u52A1",
  "sample: \u02C8s\u0251\u02D0mpl | n. | \u6837\u54C1 | a small quantity used to test quality | request a sample; sample order | Samples ship in five days; mass production takes three weeks. | \u5546\u52A1",
  "defect: \u02C8di\u02D0fekt | n. | \u7F3A\u9677 | a fault in a product | defect rate; report a defect | The defect rate fell below one percent. | \u5BA2\u670D",
  "refund: \u02C8ri\u02D0f\u028Cnd | n./v. | \u9000\u6B3E | money returned to a customer | full refund; process a refund | We refund within forty-eight hours of approval. | \u5BA2\u670D",
  "compensate: \u02C8k\u0252mpense\u026At | v. | \u8865\u507F | to make up for a loss | compensate for; compensate a customer | We compensated the client with a credit note. | \u5BA2\u670D",
  "retaliate: r\u026A\u02C8t\xE6lie\u026At | v. | \u62A5\u590D | to harm someone in return | retaliate against | Never retaliate in a public review thread. | \u5BA2\u670D",
  "apologise: \u0259\u02C8p\u0252l\u0259d\u0292a\u026Az | v. | \u9053\u6B49 | to say sorry formally | apologise for the delay; sincerely apologise | I apologise for the delay in getting back to you. | \u6C9F\u901A",
  "clarify: \u02C8kl\xE6r\u0259fa\u026A | v. | \u6F84\u6E05 | to make something clearer | clarify the requirement; clarify a detail | Let me clarify what we mean by \u201Cready to ship\u201D. | \u6C9F\u901A",
  "confirm: k\u0259n\u02C8f\u025C\u02D0m | v. | \u786E\u8BA4 | to state that something is definite | confirm by email; confirm the order | Please confirm the quantity by Monday. | \u6C9F\u901A",
  "align: \u0259\u02C8la\u026An | v. | \u5BF9\u9F50\uFF1B\u8FBE\u6210\u4E00\u81F4 | to bring into agreement | align expectations; align on scope | Let us align on the launch date before design starts. | \u6C9F\u901A",
  "bandwidth: \u02C8b\xE6ndw\u026Ad\u03B8 | n. | \u7CBE\u529B/\u8D44\u6E90\uFF08\u53E3\u8BED\uFF09 | the capacity to take on work | limited bandwidth; bandwidth for a project | My team has no bandwidth for another integration this quarter. | \u6C9F\u901A",
  "upsell: \u02C8\u028Cpsel | v. | \u5411\u4E0A\u9500\u552E | to sell a more expensive version | upsell a service; upsell opportunity | Support agents are trained to upsell extended warranty. | \u9500\u552E",
  "account manager: \u0259\u02C8ka\u028Ant \u02C8m\xE6n\u026Ad\u0292\u0259 | n. | \u5BA2\u6237\u7ECF\u7406 | the person responsible for a client relationship | your account manager; account management | Your account manager will send the revised quote today. | \u9500\u552E",
  "procurement cycle: pr\u0259\u02C8kj\u028A\u0259m\u0259nt \u02C8sa\u026Akl | n. | \u91C7\u8D2D\u5468\u671F | the time a buyer needs to approve a purchase | long procurement cycle | Enterprise procurement cycles run three to six months. | \u9500\u552E",
  "offtake: \u02C8\u0252fte\u026Ak | n. | \u627F\u8D2D\u91CF | the quantity a buyer agrees to purchase | offtake agreement | The offtake agreement guarantees minimum volume. | \u7ECF\u8425",
  "distributor: d\u026A\u02C8str\u026Abj\u0259t\u0259 | n. | \u5206\u9500\u5546 | a company that sells on behalf of a producer | local distributor; exclusive distributor | We work through a distributor in Southeast Asia. | \u7ECF\u8425",
  "tariff: \u02C8t\xE6r\u026Af | n. | \u5173\u7A0E | a tax on imported goods | import tariff; tariff rate | New tariffs changed the landed cost overnight. | \u8D38\u6613",
  "customs: \u02C8k\u028Cst\u0259mz | n. | \u6D77\u5173 | the authority that checks imported goods | customs clearance; customs duty | Customs clearance added four days. | \u8D38\u6613",
  "freight: fre\u026At | n. | \u8FD0\u8D39\uFF1B\u8D27\u7269 | goods carried in bulk, or the cost of carrying | air freight; freight cost | Sea freight is cheaper but adds three weeks. | \u8D38\u6613",
  "duty: \u02C8dju\u02D0ti | n. | \u7A0E\uFF1B\u804C\u8D23 | a tax on imports, or a responsibility | import duty; duty-free | Duties are paid by the importer of record. | \u8D38\u6613",
  "incoterm: \u02C8\u026A\u014Bk\u0259\u028At\u025C\u02D0m | n. | \u56FD\u9645\u8D38\u6613\u672F\u8BED | standard trade terms defining who pays for what | FOB; DDP; incoterms 2020 | Under DDP, the seller carries the duty. | \u8D38\u6613",
  "wholesale: \u02C8h\u0259\u028Alse\u026Al | n./adj. | \u6279\u53D1 | selling in large quantities to retailers | wholesale price; wholesale market | Wholesale buyers expect tiered pricing. | \u8D38\u6613",
  "margin call: \u02C8m\u0251\u02D0d\u0292\u026An k\u0254\u02D0l | n. | \u8FFD\u7F34\u4FDD\u8BC1\u91D1 | a demand for more collateral | face a margin call | Currency swings triggered a margin call. | \u8D38\u6613",
  "generic: d\u0292\u0259\u02C8ner\u026Ak | adj. | \u901A\u7528\u7684\uFF1B\u65E0\u54C1\u724C\u7684 | not specific or not branded | generic response; generic product | Generic replies are the fastest way to lose a client. | \u6C9F\u901A",
  "counter-offer: \u02C8ka\u028Ant\u0259r \u02C8\u0252f\u0259 | n. | \u8FD8\u4EF7 | a response to an offer with different terms | make a counter-offer | They came back with a counter-offer on payment terms. | \u8C08\u5224",
  "concession: k\u0259n\u02C8se\u0283n | n. | \u8BA9\u6B65 | something you give up in negotiation | make a concession; minor concession | Every concession should be traded for something. | \u8C08\u5224",
  "walk away: w\u0254\u02D0k \u0259\u02C8we\u026A | phr. | \u653E\u5F03\u4EA4\u6613 | to leave a negotiation without a deal | be prepared to walk away | Know your walk-away price before the call. | \u8C08\u5224",
  "bundle: \u02C8b\u028Cndl | n./v. | \u6253\u5305\u9500\u552E | a set of products sold together | product bundle; bundle a service | Bundling support with software hides the real cost. | \u9500\u552E",
  "onboarding: \u02C8\u0252nb\u0254\u02D0d\u026A\u014B | n. | \u4E0A\u624B\u6D41\u7A0B\uFF1B\u5165\u9A7B | the process of getting a user or client started | smooth onboarding; client onboarding | Onboarding takes two calls and one form. | \u5546\u52A1",
  "escalation: \u02CCesk\u0259\u02C8le\u026A\u0283n | n. | \u95EE\u9898\u5347\u7EA7 | the act of raising an issue to a higher level | escalation path; avoid escalation | Give the client a clear escalation path. | \u5BA2\u670D",
  "sentiment: \u02C8sent\u026Am\u0259nt | n. | \u60C5\u7EEA\uFF1B\u770B\u6CD5 | a general feeling or opinion | customer sentiment; sentiment analysis | Review sentiment turned negative after the delay. | \u7ECF\u8425",
  "uphold: \u028Cp\u02C8h\u0259\u028Ald | v. | \u7EF4\u62A4\uFF1B\u7EF4\u6301 | to support or confirm | uphold a standard; uphold a decision | We uphold a 48-hour response standard. | \u5546\u52A1",
  "downtime: \u02C8da\u028Anta\u026Am | n. | \u505C\u673A\u65F6\u95F4 | time when a system is not working | planned downtime; minimise downtime | Migration caused six hours of downtime. | \u79D1\u6280",
  "bandwidth cost: \u02C8b\xE6ndw\u026Ad\u03B8 k\u0252st | n. | \u5E26\u5BBD\u6210\u672C | the cost of data transfer | bandwidth cost | Video reviews pushed bandwidth costs up. | \u79D1\u6280",
  "full-funnel: f\u028Al \u02C8f\u028Cnl | adj. | \u5168\u94FE\u8DEF\u7684 | covering every stage from awareness to purchase | full-funnel strategy | The team moved from ads to full-funnel measurement. | \u8425\u9500",
  "conversion: k\u0259n\u02C8v\u025C\u02D0\u0283n | n. | \u8F6C\u5316\u7387 | the share of visitors who take the desired action | conversion rate; improve conversion | Changing the button copy lifted conversion by 6%. | \u8425\u9500",
  "positioning: p\u0259\u02C8z\u026A\u0283\u0259n\u026A\u014B | n. | \u5B9A\u4F4D | how a product is placed in the market\u2019s mind | brand positioning; premium positioning | Their positioning is \u201Cfast, not cheap\u201D. | \u8425\u9500",
  "retargeting: \u02CCri\u02D0\u02C8t\u0251\u02D0\u0261\u026At\u026A\u014B | n. | \u518D\u8425\u9500 | advertising again to people who visited before | retargeting campaign | Retargeting brings back a third of abandoned carts. | \u8425\u9500",
  "attribution: \u02CC\xE6tr\u026A\u02C8bju\u02D0\u0283n | n. | \u5F52\u56E0 | assigning credit to the channel that caused a sale | attribution model; last-click attribution | Last-click attribution overrates search. | \u8425\u9500",
  "buyer persona: \u02C8ba\u026A\u0259 p\u0259\u02C8s\u0259\u028An\u0259 | n. | \u4E70\u5BB6\u753B\u50CF | a profile of a typical customer | define buyer personas | The buyer persona is a 34-year-old store owner. | \u8425\u9500",
  "content calendar: \u02C8k\u0252ntent \u02C8k\xE6l\u026And\u0259 | n. | \u5185\u5BB9\u65E5\u5386 | a schedule of planned content | editorial calendar | The content calendar runs six weeks ahead. | \u8425\u9500",
  "inbound: \u02C8\u026Anba\u028And | adj. | \u5F15\u6D41\u7684\uFF1B\u5165\u7AD9\u7684 | coming to you rather than you chasing it | inbound leads; inbound marketing | Inbound leads close twice as fast. | \u8425\u9500",
  "market share: \u02C8m\u0251\u02D0k\u026At \u0283e\u0259 | n. | \u5E02\u573A\u4EFD\u989D | a company\u2019s share of total sales in a market | gain market share; lose market share | They bought market share with discounts. | \u7ECF\u8425",
  "cash flow: k\xE6\u0283 fl\u0259\u028A | n. | \u73B0\u91D1\u6D41 | the movement of money in and out | positive cash flow; cash flow problem | Slow payments put pressure on cash flow. | \u7ECF\u8425",
  "burn rate: b\u025C\u02D0n re\u026At | n. | \u73B0\u91D1\u6D88\u8017\u901F\u5EA6 | how fast a company spends its cash | monthly burn rate | At the current burn rate, the runway is nine months. | \u7ECF\u8425",
  "runway: \u02C8r\u028Cnwe\u026A | n. | \u8D44\u91D1\u53EF\u652F\u6491\u65F6\u95F4 | how long a company can operate before running out of cash | extend runway; twelve months of runway | Cutting the ad budget bought six more months of runway. | \u7ECF\u8425",
  "acquisition: \u02CC\xE6kw\u026A\u02C8z\u026A\u0283n | n. | \u6536\u8D2D\uFF1B\u83B7\u5BA2 | buying a company, or gaining customers | customer acquisition cost; acquisition strategy | Acquisition costs tripled after the auction changes. | \u7ECF\u8425",
  "niche: ni\u02D0\u0283 | n. | \u7EC6\u5206\u5E02\u573A | a small specialised market | niche market; find a niche | They built a niche in industrial packaging. | \u7ECF\u8425",
  "pivot: \u02C8p\u026Av\u0259t | v. | \u8F6C\u578B | to change direction strategically | pivot to; pivot away from | The company pivoted from consumer to B2B. | \u7ECF\u8425",
  "arbitrage: \u02C8\u0251\u02D0b\u026Atr\u0251\u02D0\u0292 | n. | \u5957\u5229 | profiting from price differences | price arbitrage | Resale is partly arbitrage on seasonal prices. | \u8D38\u6613",
  "grey market: \u0261re\u026A \u02C8m\u0251\u02D0k\u026At | n. | \u7070\u8272\u5E02\u573A | unofficial trade in genuine goods | grey market goods | Grey market stock undercuts authorised sellers. | \u8D38\u6613",
  "authenticity: \u02CC\u0254\u02D0\u03B8en\u02C8t\u026As\u0259ti | n. | \u771F\u4F2A\uFF1B\u771F\u5B9E\u6027 | the quality of being genuine | verify authenticity; authenticity check | Authentication is the hardest part of resale. | \u8D38\u6613",
  "logistics: l\u0259\u02C8d\u0292\u026Ast\u026Aks | n. | \u7269\u6D41 | the organisation of moving goods | logistics partner; reverse logistics | Reverse logistics is where the money leaks. | \u8D38\u6613",
  "fulfilment: f\u028Al\u02C8f\u026Alm\u0259nt | n. | \u5C65\u7EA6\uFF1B\u8BA2\u5355\u5904\u7406 | the process of receiving and shipping orders | fulfilment centre; order fulfilment | Fulfilment costs fell after consolidating warehouses. | \u8D38\u6613",
  "restock: \u02CCri\u02D0\u02C8st\u0252k | v. | \u8865\u8D27 | to fill shelves or inventory again | restock inventory; restocking fee | Best sellers restock within a week. | \u7ECF\u8425",
  "dead stock: ded st\u0252k | n. | \u6EDE\u9500\u5E93\u5B58 | goods that do not sell | clear dead stock | Dead stock ties up cash for months. | \u7ECF\u8425",
  "arbitrary: \u02C8\u0251\u02D0b\u026Atr\u0259ri | adj. | \u6B66\u65AD\u7684 | based on personal choice rather than reason | arbitrary decision; arbitrary rule | The cut-off date felt arbitrary to sellers. | \u901A\u7528",
  "incremental: \u02CC\u026A\u014Bkr\u0259\u02C8mentl | adj. | \u6E10\u8FDB\u7684\uFF1B\u589E\u91CF\u7684 | increasing gradually | incremental improvement; incremental cost | Most gains came from incremental fixes, not a redesign. | \u901A\u7528",
  "empirical: \u026Am\u02C8p\u026Ar\u026Akl | adj. | \u7ECF\u9A8C\u4E3B\u4E49\u7684\uFF1B\u5B9E\u8BC1\u7684 | based on observation rather than theory | empirical evidence; empirical study | There is little empirical evidence for the claim. | \u5B66\u672F",
  "correlation: \u02CCk\u0252r\u0259\u02C8le\u026A\u0283n | n. | \u76F8\u5173\u6027 | a statistical relationship between two things | strong correlation; correlation between | Correlation is not causation, especially here. | \u5B66\u672F",
  "threshold: \u02C8\u03B8re\u0283h\u0259\u028Ald | n. | \u95E8\u69DB\uFF1B\u9608\u503C | the level at which something starts to happen | cross a threshold; price threshold | Free shipping has a psychological threshold. | \u901A\u7528",
  "subsidy: \u02C8s\u028Cbs\u0259di | n. | \u8865\u8D34 | money paid to support an activity | government subsidy; cross-subsidy | Delivery was effectively a cross-subsidy. | \u7ECF\u8425",
  "premium: \u02C8pri\u02D0mi\u0259m | n./adj. | \u6EA2\u4EF7\uFF1B\u9AD8\u7AEF\u7684 | a higher price, or higher quality | charge a premium; premium segment | Buyers pay a premium for guaranteed condition. | \u8425\u9500",
  "turnover: \u02C8t\u025C\u02D0n\u0259\u028Av\u0259 | n. | \u8425\u4E1A\u989D\uFF1B\u4EBA\u5458\u6D41\u52A8 | total sales, or the rate staff leave | annual turnover; staff turnover | Turnover rose but margins did not. | \u7ECF\u8425",
  "distress: d\u026A\u02C8stres | n. | \u56F0\u5883 | extreme difficulty | financial distress; in distress | Distressed inventory sells at a steep discount. | \u7ECF\u8425",
  "cycle: \u02C8sa\u026Akl | n. | \u5468\u671F | a repeated sequence of events | product cycle; seasonal cycle | The resale cycle follows the retail calendar. | \u901A\u7528",
  "platform fee: \u02C8pl\xE6tf\u0254\u02D0m fi\u02D0 | n. | \u5E73\u53F0\u4F63\u91D1 | the commission a marketplace charges | platform fee; take rate | A fifteen percent platform fee changes the maths. | \u8D38\u6613",
  "take rate: te\u026Ak re\u026At | n. | \u62BD\u6210\u6BD4\u4F8B | the share of transaction value a platform keeps | raise the take rate | The take rate is the real product. | \u8D38\u6613",
  "returns policy: r\u026A\u02C8t\u025C\u02D0nz \u02C8p\u0252l\u0259si | n. | \u9000\u8D27\u653F\u7B56 | the rules for returning goods | flexible returns policy | A thirty-day returns policy is now table stakes. | \u5BA2\u670D",
  "table stakes: \u02C8te\u026Abl ste\u026Aks | n. | \u57FA\u672C\u95E8\u69DB | the minimum needed to compete | become table stakes | Fast delivery is table stakes in this market. | \u7ECF\u8425",
  "white-glove: wa\u026At \u0261l\u028Cv | adj. | \u7CBE\u7EC6\u4E0A\u95E8\u7684 | with extra care and personal service | white-glove delivery | White-glove service justifies a premium. | \u5BA2\u670D",
  "escalate expectations: \u02C8esk\u0259le\u026At \u02CCekspek\u02C8te\u026A\u0283nz | phr. | \u62AC\u9AD8\u9884\u671F | to raise what someone expects | manage expectations | Set delivery expectations on day one. | \u6C9F\u901A",
  "deliverable: d\u026A\u02C8l\u026Av\u0259r\u0259bl | n. | \u4EA4\u4ED8\u7269 | something that must be produced | key deliverables; final deliverable | The first deliverable is a written audit. | \u5546\u52A1",
  "stakeholder: \u02C8ste\u026Akh\u0259\u028Ald\u0259 | n. | \u5229\u76CA\u76F8\u5173\u65B9 | anyone affected by a decision | key stakeholder; stakeholder map | Two stakeholders still need to sign off. | \u5546\u52A1",
  "sign-off: sa\u026An \u0252f | n. | \u6700\u7EC8\u6279\u51C6 | formal approval | get sign-off; final sign-off | We need sign-off from finance before launch. | \u5546\u52A1",
  "kick-off: k\u026Ak \u0252f | n. | \u542F\u52A8\u4F1A | the first meeting of a project | kick-off call; project kick-off | The kick-off call is Thursday at nine. | \u5546\u52A1",
  "readiness: \u02C8redin\u0259s | n. | \u51C6\u5907\u5C31\u7EEA | the state of being ready | operational readiness; launch readiness | Readiness review found two open risks. | \u5546\u52A1",
  "handover: \u02C8h\xE6nd\u0259\u028Av\u0259 | n. | \u4EA4\u63A5 | the act of passing responsibility | smooth handover; handover document | The handover from sales to delivery often drops details. | \u5546\u52A1",
  "ramp-up: r\xE6mp \u028Cp | n. | \u9010\u6B65\u63D0\u5347 | a gradual increase in activity | production ramp-up | Ramp-up takes four weeks before full output. | \u7ECF\u8425"
];
var DICTIONARY = {};
for (const line of RAW) {
  const [term, phonetic, pos, cn, en, collocations, example, category] = line.split(" | ");
  DICTIONARY[term.toLowerCase()] = {
    term,
    phonetic,
    pos,
    cn,
    en,
    collocations: collocations.split("; "),
    example,
    category: category ?? "\u901A\u7528"
  };
}
var SUFFIXES = [
  ["ies", "y"],
  ["ing", ""],
  ["ing", "e"],
  ["ed", ""],
  ["ed", "e"],
  ["es", ""],
  ["s", ""],
  ["ly", ""],
  ["er", ""],
  ["est", ""],
  ["ation", "ate"],
  ["ment", ""]
];
var guess = (word) => {
  const w = word.toLowerCase().replace(/[^a-z'-]/g, "");
  if (!w) return null;
  for (const [suffix, repl] of SUFFIXES) {
    if (w.endsWith(suffix) && w.length > suffix.length + 2) {
      const base = w.slice(0, w.length - suffix.length) + repl;
      if (DICTIONARY[base]) return DICTIONARY[base];
    }
  }
  return null;
};
var lookup = (word) => {
  const w = word.toLowerCase().replace(/[’']s$/, "").replace(/[^a-z'-]/g, "");
  if (DICTIONARY[w]) return { entry: DICTIONARY[w], inflected: false };
  const g = guess(w);
  if (g) return { entry: g, inflected: true, base: g.term };
  return { entry: null, inflected: false };
};

// src/lib/engine/explain.ts
var MARKERS = [
  { re: /\b(even though|although|though|whereas|while)\b/i, role: "\u8BA9\u6B65/\u5BF9\u6BD4", label: "\u8BA9\u6B65" },
  { re: /\b(in spite of|despite)\b/i, role: "\u8BA9\u6B65\uFF08\u4ECB\u8BCD\u77ED\u8BED\uFF09", label: "\u8BA9\u6B65" },
  { re: /\b(because|since|as|due to|given that|owing to)\b/i, role: "\u539F\u56E0", label: "\u539F\u56E0" },
  { re: /\b(so that|in order to|in order that)\b/i, role: "\u76EE\u7684", label: "\u76EE\u7684" },
  { re: /\b(if|unless|provided that|once|whether)\b/i, role: "\u6761\u4EF6", label: "\u6761\u4EF6" },
  { re: /\b(when|whenever|before|after|until|as soon as|by the time)\b/i, role: "\u65F6\u95F4", label: "\u65F6\u95F4" },
  { re: /\b(which|that|who|whose|where)\b/i, role: "\u5B9A\u8BED\u4ECE\u53E5", label: "\u4FEE\u9970" },
  { re: /\b(so|therefore|thus|as a result|which means|meaning that)\b/i, role: "\u7ED3\u679C", label: "\u7ED3\u679C" }
];
var PASSIVE = /\b(am|is|are|was|were|be|been|being)\s+(\w+(?:ed|en)|known|made|given|taken|shown|built|held|sold|found|seen|done|kept|left)\b/i;
var NOMINAL = /\b\w+(tion|sion|ment|ance|ence|ity|ness|ism)\b/gi;
var PARTICIPLE_OPEN = /^\s*(\w+ing|given|based|unlike|compared|faced)\b/i;
var INVERSION = /^(never|rarely|seldom|little|not only)\b/i;
var analyseSentence = (sentence) => {
  const text = sentence.trim();
  const notes = [];
  const clauses = [];
  const positions = [];
  for (const m of MARKERS) {
    const match = text.match(new RegExp(m.re.source, "i"));
    if (match && match.index !== void 0 && match.index > 0) {
      positions.push({ index: match.index, role: m.role, marker: match[0] });
    }
  }
  positions.sort((a, b) => a.index - b.index);
  const unique = positions.filter((p, i, arr) => i === 0 || p.index !== arr[i - 1].index);
  let cursor = 0;
  unique.forEach((p) => {
    if (p.index > cursor) {
      const chunk = text.slice(cursor, p.index).trim().replace(/[,;:]$/, "");
      if (chunk.length > 2) {
        clauses.push({ text: chunk, role: clauses.length === 0 ? "\u4E3B\u53E5" : "\u5E76\u5217\u6210\u5206", marker: "" });
      }
    }
    cursor = p.index;
  });
  const tail = text.slice(cursor).trim();
  if (tail) {
    const first = unique.find((p) => p.index === cursor);
    clauses.push({ text: tail, role: first ? first.role : clauses.length === 0 ? "\u4E3B\u53E5" : "\u5E76\u5217\u6210\u5206", marker: first?.marker ?? "" });
  }
  const main = clauses.find((c) => c.role === "\u4E3B\u53E5") ?? clauses[0];
  const skeleton = main ? main.text : text;
  if (PASSIVE.test(text)) {
    notes.push({ label: "\u88AB\u52A8\u8BED\u6001", text: "\u53E5\u5B50\u7684\u4E3B\u8BED\u662F\u52A8\u4F5C\u627F\u53D7\u8005\u800C\u4E0D\u662F\u6267\u884C\u8005\u3002\u5199\u4F5C\u4E2D\u88AB\u52A8\u5E38\u7528\u4E8E\u5BA2\u89C2\u9648\u8FF0\uFF0C\u4F46\u8FDE\u7EED\u88AB\u52A8\u4F1A\u663E\u5F97\u542B\u7CCA\uFF0C\u8BFB\u8005\u4F1A\u8FFD\u95EE\u300C\u8C01\u505A\u7684\u300D\u3002" });
  }
  const noms = text.match(NOMINAL);
  if (noms && noms.length >= 2) {
    notes.push({
      label: "\u540D\u8BCD\u5316",
      text: `\u53E5\u4E2D\u51FA\u73B0\u4E86 ${[...new Set(noms.map((n) => n.toLowerCase()))].slice(0, 3).join("\u3001")} \u7B49\u540D\u8BCD\u5316\u8868\u8FBE\u3002\u540D\u8BCD\u5316\u8BA9\u8BED\u6C14\u66F4\u6B63\u5F0F\uFF0C\u4EE3\u4EF7\u662F\u52A8\u4F5C\u4E3B\u4F53\u88AB\u85CF\u8D77\u6765\uFF1B\u53E3\u8BED\u590D\u8FF0\u65F6\u53EF\u4EE5\u6539\u56DE\u52A8\u8BCD\u3002`
    });
  }
  if (PARTICIPLE_OPEN.test(text)) {
    notes.push({ label: "\u5206\u8BCD\u5F00\u5934", text: "\u53E5\u5B50\u4EE5\u5206\u8BCD\u77ED\u8BED\u5F00\u5934\uFF0C\u903B\u8F91\u4E3B\u8BED\u901A\u5E38\u5C31\u662F\u4E3B\u53E5\u4E3B\u8BED\u3002\u8BFB\u7684\u65F6\u5019\u5148\u627E\u5230\u4E3B\u53E5\u4E3B\u8BED\uFF0C\u518D\u56DE\u5934\u770B\u8FD9\u4E2A\u5206\u8BCD\u4FEE\u9970\u8C01\u3002" });
  }
  if (INVERSION.test(text)) {
    notes.push({ label: "\u5012\u88C5", text: "\u5426\u5B9A\u6216\u9650\u5236\u6027\u526F\u8BCD\u7F6E\u4E8E\u53E5\u9996\u65F6\u5F15\u8D77\u90E8\u5206\u5012\u88C5\uFF0C\u52A9\u52A8\u8BCD\u63D0\u5230\u4E3B\u8BED\u524D\u3002" });
  }
  if (clauses.length >= 3) {
    notes.push({ label: "\u4E09\u5C42\u7ED3\u6784", text: `\u8FD9\u53E5\u7531 ${clauses.length} \u4E2A\u6210\u5206\u5D4C\u5957\u7EC4\u6210\u3002\u5148\u8BFB\u4E3B\u53E5\u628A\u63E1\u4E3B\u5E72\uFF0C\u518D\u628A ${clauses.map((c) => c.role).filter((r) => r !== "\u4E3B\u53E5").join("\u3001")} \u9010\u5C42\u6302\u56DE\u53BB\u3002` });
  }
  if (countWords(text) > 38) {
    notes.push({ label: "\u957F\u53E5", text: "\u8D85\u8FC7 38 \u8BCD\u3002\u957F\u53E5\u4FE1\u606F\u5BC6\u5EA6\u9AD8\u4F46\u5DE5\u4F5C\u8BB0\u5FC6\u538B\u529B\u5927\uFF0C\u8BD5\u7740\u6309\u5206\u53E5\u91CD\u6392\u6210 2 \u53E5\uFF0C\u518D\u5BF9\u6BD4\u539F\u53E5\u4FE1\u606F\u5DEE\u3002" });
  }
  const words = countWords(text);
  const layer = words > 34 ? "\u590D\u6742\u53E5" : words > 20 ? "\u590D\u5408\u53E5" : words > 11 ? "\u7B80\u5355\u6269\u5C55\u53E5" : "\u7B80\u5355\u53E5";
  return { sentence: text, clauses, notes, skeleton, words, layer };
};
var textStats = (text) => {
  const sentences = splitSentences(text);
  const paragraphs = splitParagraphs(text);
  const words = countWords(text);
  const avg = sentences.length ? Math.round(words / sentences.length) : 0;
  return { sentences: sentences.length, paragraphs: paragraphs.length, words, avgSentence: avg };
};

// src/lib/engine/quiz.ts
var hash = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
};
var pick = (arr, seed, count) => {
  if (arr.length <= count) return [...arr];
  const out = [];
  let i = seed % arr.length;
  while (out.length < count) {
    const item = arr[i % arr.length];
    if (!out.includes(item)) out.push(item);
    i += 7;
  }
  return out;
};
var NUM_RE = /\b(\d+(?:\.\d+)?)(%| percent| billion| million| thousand| days| weeks| months| years)?\b/;
var perturbNumbers = (value, unit, seed) => {
  const n = parseFloat(value);
  const variants = [n + 2, Math.max(1, Math.round(n * 0.5)), n + 7];
  return variants.map(
    (v, i) => i === seed % 3 ? `${Number.isInteger(n) ? v : v.toFixed(1)}${unit}` : `${Number.isInteger(n) ? v : v.toFixed(1)}${unit}`
  );
};
var CONNECTOR_FUNCTION = [
  { re: /\bbecause\b/i, answer: "\u89E3\u91CA\u524D\u9762\u7ED3\u8BBA\u7684\u539F\u56E0" },
  { re: /\balthough\b|\bthough\b|\bwhile\b/i, answer: "\u5148\u8BA9\u6B65\uFF0C\u518D\u6307\u51FA\u66F4\u6709\u5206\u91CF\u7684\u7ED3\u8BBA" },
  { re: /\bbut\b|\bhowever\b|\byet\b/i, answer: "\u8F6C\u6298\uFF0C\u7EA0\u6B63\u8BFB\u8005\u53EF\u80FD\u7684\u7B2C\u4E00\u53CD\u5E94" },
  { re: /\bwhich means\b|\bso that\b|\bmeaning that\b/i, answer: "\u8BF4\u660E\u524D\u9762\u4E8B\u5B9E\u5E26\u6765\u7684\u7ED3\u679C" },
  { re: /\bif\b|\bunless\b/i, answer: "\u63D0\u51FA\u7ED3\u8BBA\u6210\u7ACB\u6240\u9700\u7684\u6761\u4EF6" },
  { re: /\bfor example\b|\bfor instance\b/i, answer: "\u7528\u4F8B\u5B50\u652F\u6491\u524D\u9762\u7684\u62BD\u8C61\u5224\u65AD" }
];
var FUNCTION_OPTIONS = [
  "\u89E3\u91CA\u524D\u9762\u7ED3\u8BBA\u7684\u539F\u56E0",
  "\u5148\u8BA9\u6B65\uFF0C\u518D\u6307\u51FA\u66F4\u6709\u5206\u91CF\u7684\u7ED3\u8BBA",
  "\u8F6C\u6298\uFF0C\u7EA0\u6B63\u8BFB\u8005\u53EF\u80FD\u7684\u7B2C\u4E00\u53CD\u5E94",
  "\u8BF4\u660E\u524D\u9762\u4E8B\u5B9E\u5E26\u6765\u7684\u7ED3\u679C",
  "\u63D0\u51FA\u7ED3\u8BBA\u6210\u7ACB\u6240\u9700\u7684\u6761\u4EF6",
  "\u7528\u4F8B\u5B50\u652F\u6491\u524D\u9762\u7684\u62BD\u8C61\u5224\u65AD"
];
var generateQuiz = (text, title) => {
  const sentences = splitSentences(text).filter((s) => s.split(/\s+/).length >= 10);
  const seed = hash(title + text.slice(0, 60));
  const questions = [];
  const vocabCandidates = [];
  for (const s of sentences) {
    for (const w of s.match(/[A-Za-z][A-Za-z'-]{4,}/g) ?? []) {
      if (DICTIONARY[w.toLowerCase()]) vocabCandidates.push({ word: w, sentence: s });
    }
  }
  const chosenVocab = [];
  for (const c of pick(vocabCandidates, seed, 3)) {
    if (!chosenVocab.some((x) => x.word.toLowerCase() === c.word.toLowerCase())) chosenVocab.push(c);
  }
  const allCn = Object.values(DICTIONARY).map((e) => e.cn);
  for (const c of chosenVocab.slice(0, 2)) {
    const entry = lookup(c.word).entry;
    if (!entry) continue;
    const distractors = pick(
      allCn.filter((cn) => cn !== entry.cn),
      seed + c.word.length,
      3
    );
    const options = [entry.cn, ...distractors].sort((a, b) => hash(a + seed) - hash(b + seed));
    questions.push({
      id: uid("q"),
      kind: "vocab",
      prompt: `\u5728\u539F\u6587\u8BED\u5883\u4E2D\uFF0C\u201C${c.word}\u201D \u6700\u63A5\u8FD1\u7684\u610F\u601D\u662F\uFF1A`,
      options,
      answer: entry.cn,
      evidence: c.sentence,
      explanation: `${entry.term}\uFF08${entry.pos}\uFF09${entry.cn}\uFF1A${entry.en}\u3002\u539F\u6587\u6240\u5728\u53E5\uFF1A${c.sentence}`
    });
  }
  const numberSentence = sentences.find((s) => NUM_RE.test(s) && s.split(/\s+/).length < 34);
  if (numberSentence) {
    const m = numberSentence.match(NUM_RE);
    if (m) {
      const [full, value, unit = ""] = m;
      const distractors = perturbNumbers(value, unit, seed);
      const options = [`${value}${unit}`, ...distractors].filter((v, i, arr) => arr.indexOf(v) === i).slice(0, 4).sort((a, b) => hash(a + seed) - hash(b + seed));
      const blanked = numberSentence.replace(full, "_____");
      questions.push({
        id: uid("q"),
        kind: "detail",
        prompt: `\u6839\u636E\u539F\u6587\uFF0C\u8865\u5168\u4E0B\u9762\u8FD9\u53E5\u8BDD\u4E2D\u7684\u7A7A\u7F3A\uFF1A${blanked}`,
        options,
        answer: `${value}${unit}`,
        evidence: numberSentence,
        explanation: `\u539F\u6587\u539F\u53E5\u4E3A\uFF1A${numberSentence}\u3002\u7EC6\u8282\u9898\u5148\u5B9A\u4F4D\u6570\u5B57\u4E0E\u5355\u4F4D\uFF0C\u518D\u68C0\u67E5\u5B83\u4FEE\u9970\u7684\u5BF9\u8C61\u662F\u5426\u4E00\u81F4\u3002`
      });
    }
  }
  const connSentence = sentences.find((s) => CONNECTOR_FUNCTION.some((c) => c.re.test(s)));
  if (connSentence) {
    const hit = CONNECTOR_FUNCTION.find((c) => c.re.test(connSentence));
    if (hit) {
      const options = pick(FUNCTION_OPTIONS.filter((o) => o !== hit.answer), seed + 3, 3);
      questions.push({
        id: uid("q"),
        kind: "inference",
        prompt: `\u4F5C\u8005\u5728\u4E0B\u9762\u8FD9\u53E5\u8BDD\u4E2D\u4F7F\u7528\u7684\u8FDE\u63A5\u8BCD\uFF0C\u4E3B\u8981\u8D77\u4EC0\u4E48\u4F5C\u7528\uFF1F\u300C${connSentence}\u300D`,
        options: [...options, hit.answer].sort((a, b) => hash(a + connSentence.length) - hash(b + connSentence.length)),
        answer: hit.answer,
        evidence: connSentence,
        explanation: `\u8BE5\u53E5\u4F7F\u7528\u4E86 \u201C${connSentence.match(hit.re)?.[0] ?? ""}\u201D \u8FD9\u4E00\u8FDE\u63A5\u6210\u5206\uFF0C\u4F5C\u7528\u662F\u300C${hit.answer}\u300D\u3002\u8BFB\u957F\u53E5\u65F6\u5148\u8BC6\u522B\u8FDE\u63A5\u8BCD\uFF0C\u5C31\u80FD\u9884\u5224\u540E\u534A\u53E5\u548C\u524D\u534A\u53E5\u7684\u5173\u7CFB\u3002`
      });
    }
  }
  return questions;
};

// src/lib/engine/grammar.ts
var CORRECTION_RULES = [
  { pattern: /\bI am agree\b/gi, replace: "I agree", reason: "agree \u662F\u52A8\u8BCD\uFF0C\u524D\u9762\u4E0D\u518D\u7528 be \u52A8\u8BCD\u3002", type: "grammar" },
  { pattern: /\bI very (like|enjoy|appreciate)\b/gi, replace: "I really $1", reason: "very \u4E0D\u80FD\u76F4\u63A5\u4FEE\u9970\u52A8\u8BCD\uFF0C\u4FEE\u9970\u52A8\u8BCD\u7528 really\u3002", type: "grammar" },
  { pattern: /\bdiscuss about\b/gi, replace: "discuss", reason: "discuss \u662F\u53CA\u7269\u52A8\u8BCD\uFF0C\u540E\u9762\u4E0D\u52A0 about\u3002", type: "grammar" },
  { pattern: /\baccording to my opinion\b/gi, replace: "in my opinion", reason: "\u56FA\u5B9A\u8BF4\u6CD5\u662F in my opinion \u6216 according to the data\u3002", type: "phrase" },
  { pattern: /\bhow to say\b/gi, replace: "how do you say", reason: "\u72EC\u7ACB\u7591\u95EE\u53E5\u9700\u8981\u52A9\u52A8\u8BCD do\u3002", type: "grammar" },
  { pattern: /\bI have (\w+) yesterday\b/gi, replace: "I $1 yesterday", reason: "\u6709\u660E\u786E\u8FC7\u53BB\u65F6\u95F4\u65F6\u7528\u4E00\u822C\u8FC7\u53BB\u65F6\uFF0C\u4E0D\u7528\u73B0\u5728\u5B8C\u6210\u65F6\u3002", type: "grammar" },
  { pattern: /\blearn knowledge\b/gi, replace: "acquire knowledge", reason: "knowledge \u4E0E acquire / gain \u642D\u914D\uFF0Clearn \u540E\u9762\u63A5\u6280\u80FD\u6216\u4E8B\u5B9E\u3002", type: "phrase" },
  { pattern: /\bopen the light\b/gi, replace: "turn on the light", reason: "\u5F00\u706F\u662F turn on the light\u3002", type: "phrase" },
  { pattern: /\bplay attention\b/gi, replace: "pay attention", reason: "\u56FA\u5B9A\u642D\u914D\u662F pay attention to\u3002", type: "phrase" },
  { pattern: /\bmake a discussion\b/gi, replace: "have a discussion", reason: "\u8BA8\u8BBA\u7528 have / hold a discussion\u3002", type: "phrase" },
  { pattern: /\bvery much (like|enjoy)\b/gi, replace: "really $1", reason: "very much \u653E\u5728\u52A8\u8BCD\u540E\u66F4\u81EA\u7136\uFF1AI like it very much\u3002", type: "natural" },
  { pattern: /\bthe price is very cheap\b/gi, replace: "the price is very low", reason: "price \u7528 high / low \u63CF\u8FF0\uFF0Ccheap \u63CF\u8FF0\u5546\u54C1\u672C\u8EAB\u3002", type: "phrase" },
  { pattern: /\bthe price is expensive\b/gi, replace: "the price is high", reason: "price \u4E0E high / low \u642D\u914D\uFF0C\u4E0D\u8BF4 expensive\u3002", type: "phrase" },
  { pattern: /\bI will go to there\b/gi, replace: "I will go there", reason: "there \u662F\u526F\u8BCD\uFF0C\u524D\u9762\u4E0D\u52A0 to\u3002", type: "grammar" },
  { pattern: /\bin the same time\b/gi, replace: "at the same time", reason: "\u56FA\u5B9A\u4ECB\u8BCD\u662F at the same time\u3002", type: "grammar" },
  { pattern: /\bcontact with (you|me|us)\b/gi, replace: "contact $1", reason: "contact \u4F5C\u52A8\u8BCD\u65F6\u662F\u53CA\u7269\u52A8\u8BCD\u3002", type: "grammar" },
  { pattern: /\bI suggest you to\b/gi, replace: "I suggest that you", reason: "suggest \u540E\u63A5 that \u4ECE\u53E5\u6216\u52A8\u540D\u8BCD\uFF0C\u4E0D\u63A5 to do\u3002", type: "grammar" },
  { pattern: /\bplease kindly\b/gi, replace: "please", reason: "please \u4E0E kindly \u53E0\u52A0\u4F1A\u663E\u5F97\u5197\u4F59\u751A\u81F3\u50AC\u4FC3\u3002", type: "natural" },
  { pattern: /\bkindly (help|send|confirm|check)\b/gi, replace: "please $1", reason: "kindly \u5728\u5546\u52A1\u90AE\u4EF6\u91CC\u5E38\u88AB\u8BFB\u6210\u65BD\u538B\uFF0C\u7528 please \u66F4\u4E2D\u6027\u3002", type: "natural" },
  { pattern: /\bAs soon as possible\b/g, replace: "at your earliest convenience", reason: "\u5546\u52A1\u4E66\u9762\u8BED\u4E2D\u66F4\u793C\u8C8C\u7684\u65F6\u9650\u8868\u8FBE\u3002", type: "natural" },
  { pattern: /\bASAP\b/g, replace: "at your earliest convenience", reason: "ASAP \u5728\u5BA2\u6237\u6C9F\u901A\u4E2D\u504F\u751F\u786C\u3002", type: "natural" },
  { pattern: /\bI want to\b/gi, replace: "We would like to", reason: "\u5546\u52A1\u8BED\u5883\u7528 would like to \u66F4\u514B\u5236\uFF0C\u4E3B\u8BED\u7528 We \u66F4\u4E13\u4E1A\u3002", type: "natural" },
  { pattern: /\bcan you\b/gi, replace: "would you be able to", reason: "\u5BF9\u5BA2\u6237\u63D0\u51FA\u8BF7\u6C42\u65F6\u7528 would you be able to \u66F4\u793C\u8C8C\u3002", type: "natural" },
  { pattern: /\bcheap(er|est)?\b/gi, replace: "cost-effective", reason: "\u63CF\u8FF0\u65B9\u6848\u65F6\u7528 cost-effective \u6BD4 cheap \u66F4\u4E13\u4E1A\u3002", type: "natural" },
  { pattern: /\ba lot of\b/gi, replace: "a significant number of", reason: "\u4E66\u9762\u4E0E\u5546\u52A1\u8868\u8FBE\u907F\u514D\u53E3\u8BED\u5316\u7684 a lot of\u3002", type: "natural" },
  { pattern: /\bget back to you\b/gi, replace: "follow up with you", reason: "follow up with you \u5728\u4E66\u9762\u5546\u52A1\u4E2D\u66F4\u660E\u786E\u3002", type: "natural" },
  { pattern: /\bstuff\b/gi, replace: "materials", reason: "stuff \u8FC7\u4E8E\u53E3\u8BED\uFF0C\u660E\u786E\u6307\u4EE3\u5BF9\u8C61\u66F4\u4E13\u4E1A\u3002", type: "natural" },
  { pattern: /\bguys\b/gi, replace: "team", reason: "\u9762\u5BF9\u5BA2\u6237\u65F6\u7528 team \u66F4\u6B63\u5F0F\u3002", type: "natural" },
  { pattern: /\bbig problem\b/gi, replace: "significant issue", reason: "\u5546\u52A1\u6C9F\u901A\u4E2D issue \u6BD4 problem \u66F4\u4E2D\u6027\u3002", type: "natural" },
  { pattern: /\bmaybe I think\b/gi, replace: "I would argue", reason: "\u53CC\u91CD\u6A21\u7CCA\u9650\u5236\u4F1A\u524A\u5F31\u89C2\u70B9\u529B\u5EA6\u3002", type: "natural" },
  { pattern: /\bI think maybe\b/gi, replace: "It seems to me that", reason: "\u4FDD\u7559\u4E0D\u786E\u5B9A\u6027\u7684\u540C\u65F6\u4FDD\u6301\u4E13\u4E1A\u8BED\u6C14\u3002", type: "natural" },
  { pattern: /\bvery important\b/gi, replace: "critical", reason: "\u7528\u66F4\u7CBE\u786E\u7684\u5F62\u5BB9\u8BCD\u63D0\u5347\u8BCD\u6C47\u5C42\u6B21\u3002", type: "natural" },
  { pattern: /\bvery big\b/gi, replace: "substantial", reason: "\u7528\u66F4\u7CBE\u786E\u7684\u5F62\u5BB9\u8BCD\u63D0\u5347\u8BCD\u6C47\u5C42\u6B21\u3002", type: "natural" },
  { pattern: /\bvery good\b/gi, replace: "strong", reason: "\u7528\u66F4\u7CBE\u786E\u7684\u5F62\u5BB9\u8BCD\u63D0\u5347\u8BCD\u6C47\u5C42\u6B21\u3002", type: "natural" },
  { pattern: /\bdo a mistake\b/gi, replace: "make a mistake", reason: "\u56FA\u5B9A\u642D\u914D\u662F make a mistake\u3002", type: "phrase" },
  { pattern: /\btake a decision\b/gi, replace: "make a decision", reason: "\u56FA\u5B9A\u642D\u914D\u662F make a decision\u3002", type: "phrase" },
  { pattern: /\bdo a research\b/gi, replace: "conduct research", reason: "research \u4E0D\u53EF\u6570\uFF0C\u642D\u914D conduct / carry out\u3002", type: "grammar" },
  { pattern: /\bmore better\b/gi, replace: "better", reason: "better \u5DF2\u662F\u6BD4\u8F83\u7EA7\uFF0C\u4E0D\u80FD\u518D\u52A0 more\u3002", type: "grammar" },
  { pattern: /\bmost cheapest\b/gi, replace: "cheapest", reason: "\u6700\u9AD8\u7EA7\u4E0D\u80FD\u53E0\u52A0 most\u3002", type: "grammar" },
  { pattern: /\bevery days\b/gi, replace: "every day", reason: "every \u540E\u63A5\u5355\u6570\u540D\u8BCD\u3002", type: "grammar" },
  { pattern: /\bin nowadays\b/gi, replace: "nowadays", reason: "nowadays \u662F\u526F\u8BCD\uFF0C\u524D\u9762\u4E0D\u52A0 in\u3002", type: "grammar" },
  { pattern: /\bthe society\b/gi, replace: "society", reason: "\u6CDB\u6307\u793E\u4F1A\u65F6\u4E0D\u52A0\u5B9A\u51A0\u8BCD\u3002", type: "grammar" },
  { pattern: /\bI very\b/gi, replace: "I really", reason: "very \u4E0D\u80FD\u4FEE\u9970\u52A8\u8BCD\u3002", type: "grammar" },
  { pattern: /\bpeoples\b/gi, replace: "people", reason: "people \u672C\u8EAB\u662F\u590D\u6570\u3002", type: "grammar" },
  { pattern: /\binformations\b/gi, replace: "information", reason: "information \u4E0D\u53EF\u6570\u3002", type: "grammar" },
  { pattern: /\badvices\b/gi, replace: "advice", reason: "advice \u4E0D\u53EF\u6570\u3002", type: "grammar" },
  { pattern: /\bfeedbacks\b/gi, replace: "feedback", reason: "feedback \u901A\u5E38\u4E0D\u53EF\u6570\u3002", type: "grammar" },
  { pattern: /\bhe don't\b/gi, replace: "he doesn't", reason: "\u7B2C\u4E09\u4EBA\u79F0\u5355\u6570\u7528 doesn\u2019t\u3002", type: "grammar" },
  { pattern: /\bshe don't\b/gi, replace: "she doesn't", reason: "\u7B2C\u4E09\u4EBA\u79F0\u5355\u6570\u7528 doesn\u2019t\u3002", type: "grammar" },
  { pattern: /\bthey was\b/gi, replace: "they were", reason: "they \u642D\u914D were\u3002", type: "grammar" },
  { pattern: /\bwe was\b/gi, replace: "we were", reason: "we \u642D\u914D were\u3002", type: "grammar" },
  { pattern: /\bI has\b/gi, replace: "I have", reason: "I \u642D\u914D have\u3002", type: "grammar" },
  { pattern: /\bthe datas\b/gi, replace: "the data", reason: "data \u5DF2\u4E3A\u590D\u6570\u5F62\u5F0F\u3002", type: "grammar" },
  { pattern: /\bwait for your reply\b/gi, replace: "look forward to your reply", reason: "\u7ED3\u5C3E\u53E5\u7528 look forward to \u66F4\u7B26\u5408\u5546\u52A1\u4E66\u4FE1\u4E60\u60EF\u3002", type: "natural" },
  { pattern: /\bI am writing to ask\b/gi, replace: "I am writing to enquire about", reason: "enquire about \u66F4\u8D34\u5408\u6B63\u5F0F\u8BE2\u76D8\u8BED\u5883\u3002", type: "natural" },
  { pattern: /\bno problem\b/gi, replace: "certainly", reason: "\u5BA2\u6237\u6C9F\u901A\u4E2D certainly \u66F4\u4E13\u4E1A\uFF0Cno problem \u504F\u968F\u610F\u3002", type: "natural" },
  { pattern: /\bwhat's your price\b/gi, replace: "could you share your pricing", reason: "\u76F4\u63A5\u95EE\u4EF7\u663E\u5F97\u751F\u786C\uFF0C\u6539\u95EE pricing \u66F4\u5F97\u4F53\u3002", type: "natural" }
];
var capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);
var preserveCase = (original, replacement) => {
  if (!original) return replacement;
  const isUpper = original[0] === original[0].toUpperCase() && /[A-Z]/.test(original[0]);
  return isUpper ? capitalize(replacement) : replacement;
};
var correctGrammar = (text) => {
  let out = text;
  const issues = [];
  for (const rule of CORRECTION_RULES) {
    const re = new RegExp(rule.pattern.source, rule.pattern.flags);
    const match = out.match(re);
    if (!match) continue;
    const before = match[0];
    let after = rule.replace;
    if (/\$\d/.test(after)) {
      after = after.replace(/\$(\d)/g, (_, i) => match[Number(i)] ?? "");
    }
    after = preserveCase(before, after);
    issues.push({ before, after, reason: rule.reason, type: rule.type });
    out = out.replace(re, after);
  }
  return { corrected: out, issues };
};
var DISCOURSE_MARKERS = [
  "however",
  "therefore",
  "moreover",
  "in addition",
  "for instance",
  "for example",
  "as a result",
  "on the other hand",
  "that said",
  "in contrast",
  "to be clear",
  "overall",
  "firstly",
  "finally",
  "in short",
  "more importantly",
  "at the same time",
  "given that",
  "while",
  "because",
  "although"
];
var countMarkers = (text) => DISCOURSE_MARKERS.filter((m) => new RegExp(`\\b${m}\\b`, "i").test(text));

// src/lib/engine/writing.ts
var roundHalf = (n) => Math.round(n * 2) / 2;
var bandFromRatio = (ratio) => {
  if (ratio >= 1.15) return 7.5;
  if (ratio >= 1) return 7;
  if (ratio >= 0.85) return 6.5;
  if (ratio >= 0.7) return 6;
  if (ratio >= 0.5) return 5.5;
  return 5;
};
var gradeIeltsWriting = (text, task, promptKeywords = []) => {
  const words = tokenize(text);
  const wordCount = words.length;
  const sentences = splitSentences(text);
  const paragraphs = splitParagraphs(text).length;
  const markers = countMarkers(text);
  const grammar = correctGrammar(text);
  const unique = new Set(words);
  const ttr = wordCount ? unique.size / wordCount : 0;
  const avgSentence = sentences.length ? wordCount / sentences.length : 0;
  const target = task === "task1" ? 150 : 250;
  const ratio = wordCount / target;
  const trBase = bandFromRatio(ratio);
  const coverage = promptKeywords.length ? termCoverage(text, promptKeywords) : 0.75;
  const trBand = roundHalf(clamp(trBase + (coverage >= 0.6 ? 0.5 : coverage < 0.3 ? -1 : 0), 4, 8.5));
  const paraIdeal = task === "task1" ? 4 : 5;
  const ccBand = roundHalf(
    clamp(5.5 + Math.min(1.5, markers.length * 0.35) + (paragraphs >= 3 ? 0.8 : -0.5) + (Math.abs(paragraphs - paraIdeal) <= 1 ? 0.4 : 0), 4, 8.5)
  );
  const lrBand = roundHalf(
    clamp(5 + ttr * 6 + Math.min(1, [...unique].filter((w) => w.length >= 8).length / 25) + (grammar.issues.filter((i) => i.type !== "grammar").length > 3 ? -0.5 : 0), 4, 8.5)
  );
  const grammarCount = grammar.issues.filter((i) => i.type === "grammar").length;
  const graBand = roundHalf(
    clamp(7.5 - grammarCount * 0.45 + (avgSentence >= 12 && avgSentence <= 26 ? 0.5 : avgSentence > 34 ? -0.5 : 0), 4, 8.5)
  );
  const overall = roundHalf((trBand + ccBand + lrBand + graBand) / 4);
  const criteria = [
    {
      key: "tr",
      label: task === "task1" ? "Task Achievement" : "Task Response",
      band: trBand,
      comment: `\u6B63\u6587 ${wordCount} \u8BCD\uFF08\u76EE\u6807 ${target}+\uFF09\u3002${coverage && coverage < 0.4 ? "\u9898\u76EE\u4E2D\u7684\u5173\u952E\u8981\u6C42\u8986\u76D6\u4E0D\u8DB3\uFF0C\u90E8\u5206\u8BBA\u70B9\u672A\u5C55\u5F00\u3002" : "\u4E3B\u8981\u4EFB\u52A1\u70B9\u5DF2\u56DE\u5E94\uFF0C\u6CE8\u610F\u6BCF\u6BB5\u90FD\u8981\u6709\u660E\u786E\u7684\u4E2D\u5FC3\u53E5\u3002"}`
    },
    {
      key: "cc",
      label: "Coherence & Cohesion",
      band: ccBand,
      comment: `${paragraphs} \u6BB5\uFF0C\u4F7F\u7528 ${markers.length} \u7C7B\u8FDE\u63A5\u624B\u6BB5\u3002${markers.length >= 3 ? "\u6BB5\u843D\u4E4B\u95F4\u6709\u53EF\u8FA8\u8BC6\u7684\u63A8\u8FDB\u5173\u7CFB\u3002" : "\u8865\u5145 therefore / however / in contrast \u4E00\u7C7B\u6807\u8BB0\uFF0C\u8BA9\u8BBA\u8BC1\u5173\u7CFB\u66F4\u6E05\u695A\u3002"}`
    },
    {
      key: "lr",
      label: "Lexical Resource",
      band: lrBand,
      comment: `\u7C7B\u7B26/\u5F62\u7B26\u6BD4 ${ttr.toFixed(2)}\u3002${ttr > 0.55 ? "\u8BCD\u6C47\u91CD\u590D\u63A7\u5236\u8F83\u597D\u3002" : "\u540C\u4E49\u66FF\u6362\u504F\u5C11\uFF0C\u6CE8\u610F\u907F\u514D\u540C\u4E00\u8868\u8FBE\u8FDE\u7EED\u51FA\u73B0\u3002"}`
    },
    {
      key: "gra",
      label: "Grammatical Range & Accuracy",
      band: graBand,
      comment: `\u5E73\u5747\u53E5\u957F ${Math.round(avgSentence)} \u8BCD\uFF0C\u68C0\u51FA ${grammarCount} \u5904\u8BED\u6CD5\u95EE\u9898\u3002${grammarCount === 0 ? "\u672C\u6B21\u672A\u53D1\u73B0\u660E\u663E\u8BED\u6CD5\u9519\u8BEF\u3002" : "\u4F18\u5148\u4FEE\u6389\u4E3B\u8C13\u4E00\u81F4\u3001\u65F6\u6001\u4E0E\u642D\u914D\u95EE\u9898\u3002"}`
    }
  ];
  const notes = grammar.issues.slice(0, 6).map((i) => ({
    title: `\u300C${i.before}\u300D\u2192\u300C${i.after}\u300D`,
    detail: i.reason,
    tag: i.type === "grammar" ? "grammar" : "lexis"
  }));
  if (ratio < 1) {
    notes.push({
      title: `\u5B57\u6570\u4E0D\u8DB3\uFF1A${wordCount}/${target}`,
      detail: "\u5B57\u6570\u4E0D\u8DB3\u4F1A\u76F4\u63A5\u538B\u4F4E Task Response \u4E0A\u9650\u3002\u8865\u5145\u4E00\u4E2A\u5177\u4F53\u4F8B\u5B50\u6216\u4E00\u5C42\u9650\u5B9A\u6761\u4EF6\uFF0C\u6BD4\u5806\u5F62\u5BB9\u8BCD\u66F4\u6709\u6548\u3002",
      tag: "logic"
    });
  }
  if (paragraphs < 3) {
    notes.push({
      title: "\u6BB5\u843D\u5212\u5206\u4E0D\u8DB3",
      detail: "\u81F3\u5C11\u4E09\u6BB5\uFF1A\u7ACB\u573A/\u6982\u8FF0\u3001\u4E24\u4E2A\u5206\u8BBA\u70B9\uFF08\u6216\u4E24\u6761\u6570\u636E\u8D8B\u52BF\uFF09\u3001\u7ED3\u8BBA\u3002\u8003\u5B98\u9700\u8981\u5728 10 \u79D2\u5185\u770B\u5230\u7ED3\u6784\u3002",
      tag: "logic"
    });
  }
  if (task === "task1" && !/\b(percent|per cent|increase|decrease|rise|fall|figure|respectively|compared)\b/i.test(text)) {
    notes.push({
      title: "Task 1 \u7F3A\u5C11\u6570\u636E\u63CF\u8FF0\u8BED\u8A00",
      detail: "\u56FE\u8868\u9898\u9700\u8981\u660E\u786E\u5F15\u7528\u6570\u636E\u3001\u6BD4\u8F83\u8D8B\u52BF\uFF0C\u5982 rose from 12 percent to 21 percent, while...",
      tag: "lexis"
    });
  }
  if (/\bI think\b|\bIn my opinion\b/gi.test(text) && task === "task2") {
    notes.push({
      title: "\u89C2\u70B9\u8868\u8FBE\u53EF\u4EE5\u66F4\u514B\u5236",
      detail: 'Task 2 \u5141\u8BB8\u7B2C\u4E00\u4EBA\u79F0\uFF0C\u4F46 "I think" \u9891\u7E41\u51FA\u73B0\u4F1A\u663E\u5F97\u53E3\u8BED\u5316\u3002\u7528 It is arguable that / The evidence suggests that \u63D0\u5347\u8BED\u57DF\u3002',
      tag: "natural"
    });
  }
  return { band: overall, criteria, notes, wordCount, paragraphs, markers };
};

// src/lib/engine/expression.ts
var INTENTS = [
  {
    id: "delay",
    intent: "\u8BF4\u660E\u5EF6\u671F\u5E76\u7ED9\u51FA\u65B0\u65F6\u95F4",
    keywords: ["\u5EF6\u671F", "\u5EF6\u8FDF", "\u63A8\u8FDF", "\u665A", "delay", "late"],
    variants: [
      { register: "daily", en: "Sorry, the order is going to be a few days late. It should ship by Friday.", note: "\u53E3\u8BED\u901A\u77E5\u540C\u4E8B\uFF0C\u76F4\u63A5\u8BF4\u4E8B\u5B9E\u52A0\u65B0\u65F6\u95F4\uFF0C\u907F\u514D\u542B\u7CCA\u3002" },
      { register: "formal", en: "I am writing to let you know that your order will be delayed by five working days, and to confirm a revised dispatch date of 12 December.", note: "\u4E66\u9762\u544A\u77E5\u5BA2\u6237\uFF1A\u5148\u8BF4\u660E\u53D8\u52A8\uFF0C\u518D\u7ED9\u786E\u5B9A\u65E5\u671F\uFF0C\u4E0D\u7ED9\u6A21\u7CCA\u533A\u95F4\u3002" },
      { register: "negotiation", en: "We can hold the 12 December dispatch if we prioritise your line, but that means moving one other shipment by three days. Shall we proceed on that basis?", note: "\u628A\u5EF6\u671F\u53D8\u6210\u9700\u8981\u5BF9\u65B9\u786E\u8BA4\u7684\u53D6\u820D\uFF0C\u540C\u65F6\u5C55\u793A\u4F60\u5DF2\u505A\u8FC7\u6392\u4EA7\u3002" }
    ]
  },
  {
    id: "discount",
    intent: "\u62D2\u7EDD\u964D\u4EF7\u4F46\u4FDD\u7559\u5408\u4F5C",
    keywords: ["\u964D\u4EF7", "\u6298\u6263", "\u4FBF\u5B9C", "discount", "price"],
    variants: [
      { register: "daily", en: "I can not go lower on the price, but I can include free shipping.", note: "\u76F4\u63A5\u7ED9\u51FA\u66FF\u4EE3\u8BA9\u6B65\uFF0C\u907F\u514D\u53EA\u8BF4 no\u3002" },
      { register: "formal", en: "Our pricing already reflects the specification agreed in September; however, we can absorb the inland freight cost for this order.", note: "\u5148\u89E3\u91CA\u4EF7\u683C\u4F9D\u636E\uFF0C\u518D\u7ED9\u4E00\u6B21\u6027\u8BA9\u6B65\uFF0C\u907F\u514D\u5F62\u6210\u5148\u4F8B\u3002" },
      { register: "negotiation", en: "A 4 percent reduction is possible against a 12-month volume commitment, paid in two instalments. Without the commitment, the current price stands.", note: "\u8BA9\u6B65\u5FC5\u987B\u7ED1\u5B9A\u6761\u4EF6\uFF0C\u5E76\u628A\u6761\u4EF6\u8BF4\u5F97\u53EF\u6267\u884C\u3001\u53EF\u6838\u7B97\u3002" }
    ]
  },
  {
    id: "payment",
    intent: "\u50AC\u6B3E",
    keywords: ["\u50AC\u6B3E", "\u4ED8\u6B3E", "\u8D26\u671F", "invoice", "payment"],
    variants: [
      { register: "daily", en: "Just checking in on the invoice \u2014 is it scheduled for this week?", note: "\u8F7B\u677E\u63D0\u9192\uFF0C\u9002\u5408\u5173\u7CFB\u7A33\u5B9A\u7684\u8001\u5BA2\u6237\u3002" },
      { register: "formal", en: "Invoice 2041 for USD 18,400 fell due on 30 November. Could you confirm the payment date, or let us know if anything is missing on your side?", note: "\u5199\u6E05\u5355\u53F7\u3001\u91D1\u989D\u3001\u5230\u671F\u65E5\uFF0C\u5E76\u7559\u4E00\u4E2A\u4F53\u9762\u7684\u53F0\u9636\u3002" },
      { register: "negotiation", en: "We can extend terms to 45 days from the next order onwards, provided the current invoice is settled this week.", note: "\u7528\u672A\u6765\u6761\u4EF6\u6362\u5F53\u524D\u56DE\u6B3E\uFF0C\u6BD4\u5355\u7EAF\u65BD\u538B\u6709\u6548\u3002" }
    ]
  },
  {
    id: "clarify",
    intent: "\u786E\u8BA4\u5BA2\u6237\u9700\u6C42",
    keywords: ["\u786E\u8BA4", "\u9700\u6C42", "\u6F84\u6E05", "\u8981\u6C42", "clarify", "requirement"],
    variants: [
      { register: "daily", en: "So you need it faster \u2014 how fast, exactly?", note: "\u53E3\u8BED\u6F84\u6E05\uFF0C\u95EE\u9898\u8D8A\u5177\u4F53\u8D8A\u597D\u3002" },
      { register: "formal", en: "To make sure we quote accurately, could you confirm the target delivery date, the monthly volume, and whether the current packaging must be retained?", note: "\u628A\u6A21\u7CCA\u9700\u6C42\u62C6\u6210\u4E09\u4E2A\u53EF\u56DE\u7B54\u7684\u95EE\u9898\uFF0C\u5E76\u8BF4\u660E\u4E3A\u4EC0\u4E48\u95EE\u3002" },
      { register: "negotiation", en: "If the priority is speed rather than unit cost, we can air-freight the first batch and move to sea freight from month two. Which matters more in Q1?", note: "\u7528\u53D6\u820D\u5F0F\u63D0\u95EE\u903C\u51FA\u771F\u5B9E\u4F18\u5148\u7EA7\u3002" }
    ]
  },
  {
    id: "apology",
    intent: "\u4E3A\u8D28\u91CF\u95EE\u9898\u9053\u6B49\u5E76\u63D0\u51FA\u8865\u6551",
    keywords: ["\u9053\u6B49", "\u8D28\u91CF", "\u95EE\u9898", "\u6295\u8BC9", "apolog", "quality"],
    variants: [
      { register: "daily", en: "That is our mistake. We will replace all 37 units and cover the shipping.", note: "\u5148\u8BA4\u8D23\uFF0C\u518D\u7ED9\u52A8\u4F5C\u3002" },
      { register: "formal", en: "We apologise for the defect in the latest batch. Our inspection found a packaging fault, and a replacement batch will be dispatched on Thursday.", note: "\u9053\u6B49 + \u539F\u56E0 + \u65F6\u95F4\u8868\uFF0C\u4E09\u4EF6\u4E8B\u7F3A\u4E00\u4E0D\u53EF\u3002" },
      { register: "negotiation", en: "We will replace the affected units at our cost and apply a 5 percent credit on your next order, provided we can review the handling process together.", note: "\u8865\u507F\u4E0E\u5171\u540C\u8C03\u67E5\u7ED1\u5B9A\uFF0C\u907F\u514D\u65E0\u9650\u8D23\u4EFB\u3002" }
    ]
  },
  {
    id: "followup",
    intent: "\u8DDF\u8FDB\u6CA1\u6709\u56DE\u590D\u7684\u5BA2\u6237",
    keywords: ["\u8DDF\u8FDB", "\u56DE\u590D", "\u6CA1\u56DE", "follow", "reply"],
    variants: [
      { register: "daily", en: "Any thoughts on the quote I sent last week?", note: "\u77ED\u5E73\u5FEB\uFF0C\u9002\u5408\u5DF2\u7ECF\u804A\u8FC7\u7684\u5BF9\u8C61\u3002" },
      { register: "formal", en: "I wanted to follow up on the quotation sent on 2 December. If the timing is not right, I am happy to revisit this in January.", note: "\u7ED9\u5BF9\u65B9\u4E00\u4E2A\u4F53\u9762\u7684\u9000\u51FA\u9009\u9879\uFF0C\u56DE\u590D\u7387\u66F4\u9AD8\u3002" },
      { register: "negotiation", en: "We are holding production capacity for you until Friday. After that, the next available slot moves to the second week of January.", note: "\u7528\u771F\u5B9E\u7684\u8D44\u6E90\u7EA6\u675F\u5236\u9020\u65F6\u9650\uFF0C\u800C\u4E0D\u662F\u865A\u6784\u7D27\u8FEB\u611F\u3002" }
    ]
  },
  {
    id: "decline",
    intent: "\u793C\u8C8C\u62D2\u7EDD\u4E0D\u5408\u7406\u8981\u6C42",
    keywords: ["\u62D2\u7EDD", "\u4E0D\u884C", "\u4E0D\u80FD", "decline", "refuse"],
    variants: [
      { register: "daily", en: "We can not do that this month, but here is what we can do.", note: "\u62D2\u7EDD\u8981\u8DDF\u7740\u66FF\u4EE3\u65B9\u6848\u3002" },
      { register: "formal", en: "Unfortunately we are unable to accept the 60-day terms on this order; we can offer 30 days, or 45 days against a signed annual agreement.", note: "\u5148\u8BF4\u660E\u4E0D\u80FD\u63A5\u53D7\u7684\u5177\u4F53\u6761\u6B3E\uFF0C\u518D\u7ED9\u4E24\u4E2A\u53EF\u9009\u9879\u3002" },
      { register: "negotiation", en: "That scope would require a separate budget line. If it is essential, we can add it and adjust the delivery date accordingly.", note: "\u4E0D\u76F4\u63A5\u8BF4\u4E0D\uFF0C\u800C\u662F\u628A\u6210\u672C\u663E\u6027\u5316\u3002" }
    ]
  },
  {
    id: "pitch",
    intent: "\u4ECB\u7ECD\u670D\u52A1\u5E76\u7559\u4E0B\u8FFD\u95EE",
    keywords: ["\u4ECB\u7ECD", "\u670D\u52A1", "\u6211\u4EEC\u505A", "pitch", "introduce"],
    variants: [
      { register: "daily", en: "We handle production, quality checks and shipping, mostly for brands doing 500 to 2,000 orders a month.", note: "\u7528\u89C4\u6A21\u533A\u95F4\u8BA9\u5BF9\u65B9\u81EA\u6211\u5BF9\u53F7\u5165\u5EA7\u3002" },
      { register: "formal", en: "We support mid-sized brands with in-house production, third-party inspection and consolidated fulfilment, which typically shortens lead time by two weeks.", note: "\u4E00\u53E5\u8BDD\u8BF4\u6E05\u505A\u4EC0\u4E48\u3001\u4E3A\u8C01\u505A\u3001\u5E26\u6765\u4EC0\u4E48\u6539\u53D8\u3002" },
      { register: "negotiation", en: "Most clients come to us after a quality failure elsewhere. If that is your situation, the first thing we would do is audit the last three batches.", note: "\u7528\u5BF9\u65B9\u7684\u75DB\u70B9\u5F00\u573A\uFF0C\u628A\u4ECB\u7ECD\u53D8\u6210\u8BCA\u65AD\u3002" }
    ]
  },
  {
    id: "meeting",
    intent: "\u5B89\u6392\u4F1A\u8BAE / \u6539\u671F",
    keywords: ["\u4F1A\u8BAE", "\u6539\u671F", "\u65F6\u95F4", "meeting", "schedule"],
    variants: [
      { register: "daily", en: "Can we move the call to Thursday afternoon?", note: "\u7ED9\u51FA\u5177\u4F53\u66FF\u4EE3\u65F6\u95F4\uFF0C\u51CF\u5C11\u6765\u56DE\u3002" },
      { register: "formal", en: "Would Thursday at 15:00 CET work for you? If not, I can offer Friday morning.", note: "\u7ED9\u4E24\u4E2A\u9009\u9879\uFF0C\u5E76\u6CE8\u660E\u65F6\u533A\u3002" },
      { register: "negotiation", en: "Before we meet, could you send the volume forecast? It will change which options we bring to the table.", note: "\u628A\u4F1A\u8BAE\u524D\u63D0\u6761\u4EF6\u8BF4\u6E05\u695A\uFF0C\u907F\u514D\u4F1A\u4E0A\u7A7A\u8F6C\u3002" }
    ]
  },
  {
    id: "objection",
    intent: "\u56DE\u5E94\u201C\u4F60\u4EEC\u592A\u8D35\u4E86\u201D",
    keywords: ["\u592A\u8D35", "\u4EF7\u683C\u9AD8", "\u8D35", "expensive"],
    variants: [
      { register: "daily", en: "It is more per unit, but you will not need to re-order twice.", note: "\u628A\u5355\u4EF7\u6362\u6210\u603B\u6210\u672C\u3002" },
      { register: "formal", en: "Our unit price is higher, though the defect rate is below one percent, which typically removes the rework cost you are carrying now.", note: "\u7528\u53EF\u9A8C\u8BC1\u7684\u6307\u6807\u56DE\u5E94\u4EF7\u683C\uFF0C\u800C\u4E0D\u662F\u5F3A\u8C03\u54C1\u724C\u3002" },
      { register: "negotiation", en: "If cost is the constraint, we can reduce the specification rather than the price \u2014 same margin, lower landed cost. Would that work?", note: "\u628A\u4EF7\u683C\u8C08\u5224\u8F6C\u6210\u89C4\u683C\u8C08\u5224\uFF0C\u4FDD\u4F4F\u6BDB\u5229\u3002" }
    ]
  }
];
var findIntent = (text) => {
  const t = text.toLowerCase();
  let best = null;
  for (const entry of INTENTS) {
    let score = 0;
    for (const k of entry.keywords) if (t.includes(k.toLowerCase())) score += 1;
    if (score > 0 && (!best || score > best.score)) best = { entry, score };
  }
  return best?.entry ?? null;
};
export {
  INTENTS,
  analyseSentence,
  findIntent,
  generateQuiz,
  gradeIeltsWriting,
  textStats
};
