import {useApp} from '../context/AppContext';
export function StudyMoment({kind,text}:{kind:'learn'|'win'|'retry'|'focus';text:string}){
 const {settings}=useApp();
 if(settings.mode==='reading'||settings.mode==='stress')return null;
 const asset=kind==='learn'?'reading':kind==='focus'?'clutch':'blue';
 return <div className={'study-moment study-moment-'+kind}><img src={'/assets/mascots/spyll-mascot-'+asset+'.svg'} alt="" width={62} height={40} loading="lazy"/><span>{text}</span></div>;
}
