import './review-visuals.css';
import type {ReviewDiagram as Diagram} from '../engines/paperReview';
const process:Diagram={title:'Research process at a glance',description:'Use the same sequence in a flowchart; connect it to your chosen research problem.',kind:'flow',items:['Define problem','Review literature','Objectives / hypotheses','Research design','Sampling','Collect data','Analyse / test','Interpret results','Report findings']};
const diagrams:Record<string,Diagram>={
 '1a':{title:'Method vs methodology',description:'The techniques sit inside the overall research approach.',kind:'compare',items:['Methods · How data is collected and analysed','Methodology · Why those techniques suit the research problem']},
 '1c':{title:'NOIR measurement scales',description:'Each successive scale adds measurement properties.',kind:'scale',items:['Nominal · Categories','Ordinal · Ordered categories','Interval · Equal intervals','Ratio · True zero']},
 '2a':{title:'Three ways to reason',description:'Distinguish the direction of reasoning and the strength of the conclusion.',kind:'compare',items:['Deduction · Rule → specific conclusion','Induction · Observations → general pattern','Abduction · Observation → plausible explanation']},
 '2b':process,'8a':process,'11b':process,
 '3a':{title:'AI-assisted literature review',description:'Always verify original research and citations yourself.',kind:'flow',items:['Frame question','Search literature','Screen relevance','Read and verify sources','Summarise evidence and gaps']},
 '4b':{title:'Principles of experimental design',description:'Three controls for a more trustworthy experiment.',kind:'compare',items:['Randomisation · Reduce selection bias','Replication · Estimate variation','Local control · Reduce nuisance variation']},
 '5a':{title:'Sound measurement',description:'An instrument should satisfy all three checks.',kind:'compare',items:['Validity · Measures intended construct','Reliability · Consistent results','Practicality · Feasible and usable']},
 '6b':{title:'Two sources of evidence',description:'Select data based on the research objective.',kind:'compare',items:['Primary · Firsthand, specific, more collection effort','Secondary · Already available, faster, check relevance and quality']},
 '9b':{title:'Rating and ranking',description:'Ratings assess objects independently; rankings order them relative to one another.',kind:'compare',items:['Rating · A = 4/5, B = 4/5, C = 2/5','Ranking · A first, B second, C third']},
 '10a':{title:'Example of a Likert scale',description:'Respond to a statement using ordered agreement categories.',kind:'scale',items:['1 · Strongly disagree','2 · Disagree','3 · Neutral','4 · Agree','5 · Strongly agree']},
 '10b':{title:'Build and test an instrument',description:'Draft items with AI assistance, but validate them with people and evidence.',kind:'flow',items:['Define AI anxiety','Select dimensions','Draft items','Choose response scale','Expert review + pilot','Check validity and reliability','Revise instrument']},
 '13a':{title:'Mean, median, mode',description:'Three distinct ways to describe a typical value.',kind:'compare',items:['Mean · Sum / number of values','Median · Middle of ordered values','Mode · Most frequent value']}
};
export function ReviewVisual({label,custom,useDefault=true}:{label:string;custom?:Diagram;useDefault?:boolean}){
 const diagram=custom??(useDefault?diagrams[label]:undefined);if(!diagram)return null;
 return <figure className="review-visual" aria-label={diagram.title}><figcaption><span className="review-visual-kicker">VISUAL RECAP</span><h4>{diagram.title}</h4><p>{diagram.description}</p></figcaption><ol className={'review-diagram review-diagram-'+diagram.kind}>{diagram.items.map((item,i)=><li key={item}><span aria-hidden="true">{String(i+1).padStart(2,'0')}</span><span>{item}</span></li>)}</ol></figure>
}
