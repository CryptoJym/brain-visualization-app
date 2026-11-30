import XaiPortraitControls from './XaiPortraitControls';
import React,{useState,useEffect} from 'react';
import CortexBrand from '../CortexBrand';
import {PORTRAIT_OPTIONS,normalizePortraitChoices,compilePortraitBrief,compileImagePrompt} from '../../utils/neurohero/portraitBrief.mjs';
import {getDevicePortrait} from '../../utils/neurohero/portraitDevice.mjs';
import DevicePortraitControls from './DevicePortraitControls';
const LABELS={presentation:'Hero presentation',skinTone:'Skin tone',build:'Build',hair:'Hair',accessibility:'Visible accessibility detail',setting:'Setting'};
const pretty=value=>value.replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase());
export function HeroPortraitPlaceholder({profile,choices,asset,className=''}){
 const brief=compilePortraitBrief(profile,choices),[image,setImage]=useState({url:null,state:asset?'loading':'none'});
 useEffect(()=>{let active=true,url;setImage({url:null,state:asset?'loading':'none'});if(asset)getDevicePortrait(asset).then(async blob=>{if(!blob)throw new Error('Missing image');url=URL.createObjectURL(blob);const img=new Image();img.src=url;await img.decode();if(active)setImage({url,state:'ready'});else URL.revokeObjectURL(url);}).catch(()=>{if(active)setImage({url:null,state:'missing'});});return()=>{active=false;if(url)URL.revokeObjectURL(url);};},[asset?.id,asset?.sha256]);
 const ticks=Array.from({length:36},(_,i)=>i*10);
 return <figure className={`nh-portrait ${className}`} data-theme={brief.theme} data-portrait-state={image.state}>{image.url?<img src={image.url} alt={`${brief.title} chosen fictional hero artwork`}/>:<div className="nh-portrait-placeholder" aria-label="Symbolic emblem, not a generated character">
  <svg className="rm-astrolabe-svg" viewBox="0 0 320 400" aria-hidden="true">
    <defs>
      <radialGradient id="rmEmblemAura" cx="50%" cy="38%" r="46%">
        <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.34"/>
        <stop offset="55%" stopColor="#d4ad5a" stopOpacity="0.12"/>
        <stop offset="100%" stopColor="#070c12" stopOpacity="0"/>
      </radialGradient>
    </defs>
    <rect width="320" height="400" fill="url(#rmEmblemAura)"/>
    <circle cx="160" cy="148" r="118" fill="none" stroke="rgba(212,173,90,0.28)" strokeWidth="1"/>
    <circle cx="160" cy="148" r="104" fill="none" stroke="rgba(56,189,248,0.24)" strokeWidth="0.8" strokeDasharray="3 5"/>
    <circle cx="160" cy="148" r="82" fill="none" stroke="rgba(212,173,90,0.42)" strokeWidth="1.1"/>
    <ellipse cx="160" cy="148" rx="114" ry="40" fill="none" stroke="rgba(56,189,248,0.22)" strokeWidth="0.9" transform="rotate(-24 160 148)"/>
    <ellipse cx="160" cy="148" rx="114" ry="40" fill="none" stroke="rgba(212,173,90,0.22)" strokeWidth="0.9" transform="rotate(24 160 148)"/>
    <line x1="160" y1="18" x2="160" y2="278" stroke="rgba(212,173,90,0.18)" strokeWidth="0.8"/>
    <line x1="28" y1="148" x2="292" y2="148" stroke="rgba(56,189,248,0.18)" strokeWidth="0.8"/>
    {ticks.map(deg=>{const rad=(deg*Math.PI)/180,r1=deg%90===0?108:deg%30===0?112:114,r2=118;return <line key={deg} x1={(160+Math.cos(rad)*r1).toFixed(1)} y1={(148+Math.sin(rad)*r1).toFixed(1)} x2={(160+Math.cos(rad)*r2).toFixed(1)} y2={(148+Math.sin(rad)*r2).toFixed(1)} stroke={deg%90===0?'#d4ad5a':'rgba(212,173,90,0.4)'} strokeWidth={deg%90===0?'1.4':'0.8'}/>;})}
    <polygon points="160,24 164,34 156,34" fill="#d4ad5a"/>
    <circle cx="160" cy="148" r="60" fill="#091119" stroke="rgba(212,173,90,0.52)" strokeWidth="1.2"/>
  </svg>
  <img className="nh-emblem" src="/brand/logo-mark-light.svg" alt=""/><b>{brief.title}</b><small>{image.state==='loading'?'Loading saved artwork…':image.state==='missing'?'Saved image is not available on this device':'Symbolic edition'}</small></div>}<figcaption>{image.url?(asset?.provider==='xAI'?'xAI-generated artwork · reused for printing':'Your saved device artwork · reused for printing'):'Compass emblem · no AI portrait generated'}</figcaption></figure>;
}
export default function NeuroheroPortrait({profile,choices,onChange,asset,onAsset,onDone,onBack}){
 const clean=normalizePortraitChoices(choices),patch=(key,value)=>onChange({...clean,[key]:value});
 return <main className="cc-shell nh-portrait-studio"><header className="cc-nav"><div className="cc-brand"><CortexBrand/></div><button className="cc-secondary" onClick={onBack}>Back to hero atlas</button></header><section className="nh-portrait-shell"><div><span className="cc-eyebrow">PORTRAIT STUDIO · YOUR VISUAL CHOICE</span><h1>Choose how your hero shows up.</h1><p>Your visual choices do not change the scientific interpretation. Accepted artwork stays the same across repeat PDF exports.</p><div className="nh-portrait-controls">{Object.entries(PORTRAIT_OPTIONS).map(([key,values])=><label key={key}><span>{LABELS[key]}</span><select aria-label={LABELS[key]} value={clean[key]} onChange={e=>patch(key,e.target.value)}>{values.map(v=><option key={v} value={v}>{pretty(v)}</option>)}</select></label>)}</div><XaiPortraitControls profile={profile} choices={clean} onAsset={onAsset}/><DevicePortraitControls profile={profile} choices={choices} asset={asset} onAsset={onAsset}/></div><aside><HeroPortraitPlaceholder profile={profile} choices={clean} asset={asset}/><details className="nh-brief"><summary>Review the minimal visual brief</summary><p>{compileImagePrompt(profile,choices)}</p><p>Only visual choices and approved symbolic motifs are included. History, diagnoses, sex/hormonal context and private answers are excluded.</p></details></aside></section><div className="nh-lab-actions"><button className="cc-secondary" onClick={onBack}>Back to hero atlas</button><button className="cc-primary" onClick={onDone}>Use this visual direction →</button></div></main>;
}
