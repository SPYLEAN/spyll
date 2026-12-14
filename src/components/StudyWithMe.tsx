import {useEffect,useRef} from 'react';
import {useRouter} from '../lib/router';
import {mountStudyWithMe} from '../study-with-me/mount.js';
import '../study-with-me/study-with-me.css';

// The only React bridge. The vanilla module is mounted once above route changes.
export default function StudyWithMe(){
  const host=useRef<HTMLDivElement>(null);
  const controller=useRef<ReturnType<typeof mountStudyWithMe>|null>(null);
  const {pathname,navigate}=useRouter();
  useEffect(()=>{
    if(!host.current)return;
    const instance=mountStudyWithMe(host.current,{navigate});
    controller.current=instance;
    return()=>{instance.destroy();controller.current=null};
  },[navigate]);
  useEffect(()=>controller.current?.setRoute(pathname),[pathname,navigate]);
  return <div ref={host} hidden/>;
}
