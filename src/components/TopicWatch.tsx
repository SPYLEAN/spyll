import {useState} from 'react';
import {STUDY_VIDEOS,STUDY_EXTERNAL_VIDEOS,videoSearchUrl,videoWatchUrl,videoEmbedUrl} from '../lib/studyVideos';
export function TopicWatch({subject,topicId,title,online}:{subject:string;topicId:string;title:string;online:boolean}){
 const [playing,setPlaying]=useState(false);
 const video=STUDY_VIDEOS[topicId];
 const external=STUDY_EXTERNAL_VIDEOS[topicId];
 return <section className="watch-studio" aria-label="Topic video learning">
   <div className="watch-studio-header"><div><span className="signature-eyebrow">SPYLL. / WATCH</span><h2>See it in action.</h2></div><span className="watch-studio-tag">OPTIONAL</span></div>
   {video?<><div className="watch-studio-video">
    {playing&&online?<iframe title={video.title} src={videoEmbedUrl(video)} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen/>:
    <button className="watch-studio-cover" type="button" disabled={!online} onClick={()=>setPlaying(true)} aria-label={'Load video: '+video.title}><span className="watch-studio-play" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M8 5v14l12-7z"/></svg></span><span> {online?'Load video':'Available when online'}</span></button>}
   </div><div className="watch-studio-caption"><div><strong>{video.focus}</strong><span>{video.title} · {video.channel}</span>{video.start!==undefined&&<span>Starts at the relevant chapter of a longer tutorial.</span>}</div>{playing&&<button type="button" className="btn btn-sm btn-secondary" onClick={()=>setPlaying(false)}>Close video</button>}</div>
   {online&&<a className="watch-studio-link" href={videoWatchUrl(video)} target="_blank" rel="noopener noreferrer">Open on YouTube ↗</a>}
   <p className="watch-studio-note">Optional resource. If the embedded player is unavailable or requires sign-in, open on YouTube or keep learning from the notes.</p>
   {online&&<a className="watch-studio-link" href={videoSearchUrl(subject,title)} target="_blank" rel="noopener noreferrer">Find other topic videos ↗</a>}</>:external?<><div className="watch-studio-caption"><div><strong>{external.focus}</strong><span>{external.title} · {external.channel}</span></div></div>{online?<a className="btn btn-secondary watch-search" href={external.url} target="_blank" rel="noopener noreferrer">Open publisher resource ↗</a>:<span className="watch-studio-note">Available when online.</span>}<p className="watch-studio-note">Selected by topic and publisher description. Opens a publisher video or course page; supplementary to your syllabus. Playback and access may vary.</p>{online&&<a className="watch-studio-link" href={videoSearchUrl(subject,title)} target="_blank" rel="noopener noreferrer">Find other topic videos ↗</a>}</>:<><p className="watch-studio-note">No selected video for this exact topic yet. Explore results separately; they have not been reviewed by spyll.</p>{online?<a className="btn btn-secondary watch-search" href={videoSearchUrl(subject,title)} target="_blank" rel="noopener noreferrer">Find topic videos ↗</a>:<span className="watch-studio-note">Video search is available online.</span>}</>}
 </section>;
}
