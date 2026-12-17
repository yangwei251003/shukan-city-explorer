import React,{useEffect,useMemo,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {cities as sample,datasetNotice} from './data.mjs';
import type {City} from '../src/types';
import {number,projectionSeries,sumGDP,downloadFile} from '../src/lib/metrics';
import {metricValue,csvText} from '../src/lib/v3';
import CityBlocks from './CityBlocks';
import './style.css';

const cities=sample as unknown as (City&{seed:number})[];
const pages=[['overview','探索样例'],['compare','城市比较'],['scenario','情景推演'],['models','合成街区'],['sources','代码与来源']] as const;
type Page=typeof pages[number][0];
function readPage():Page|null {
  if (!location.hash || location.hash==='#/') return 'overview';
  return pages.find(([id])=>location.hash==='#/'+id)?.[0]??null;
}
const query = new URLSearchParams(location.search);
function assumption(key:string,fallback:number){
 const raw=query.get(key);
 if(!raw || !/^-?\d+(?:\.\d+)?$/.test(raw))return fallback;
 const value=Number(raw);
 return value>=-3&&value<=5&&Number.isInteger(value*2)?value:fallback;
}
const cityIds=query.get('cities')?.split(',')??[];
const initialCities=cities.filter(c=>cityIds.includes(c.id));
const target=Number(query.get('year'));
function App(){
 const [link,setLink]=useState('');
  const [page,setPage]=useState<Page>(()=>readPage()??"overview"),[selected,setSelected]=useState(cities[0].id);
  const [metric,setMetric]=useState<'gdp'|'population'|'industry'>('gdp');
  const [compare,setCompare]=useState((initialCities.length?initialCities:cities).map(c=>c.id));
  const [a,setA]=useState(assumption('a',0)),[b,setB]=useState(assumption('b',2)),[year,setYear]=useState(Number.isInteger(target)&&target>=2026&&target<=2030?target:2030);
  useEffect(()=>setLink(''),[a,b,year,compare]);
  async function share(){
    const url=new URL(location.href);
    url.search=new URLSearchParams({cities:compare.join(','),a:String(a),b:String(b),year:String(year)}).toString();
    url.hash='/scenario';
    try{await navigator.clipboard.writeText(url.href);setLink('已复制')}catch{setLink(url.href)}
  };
  const [downloaded,setDownloaded]=useState(false);
  const [recovered,setRecovered]=useState(false);
  useEffect(()=>{
    const onHash=()=>{
      const next=readPage();
      if (!next) history.replaceState(history.state,'','#/overview');
      setRecovered(!next);
      setPage(next??'overview');
    };
    if (!readPage()) onHash();
    addEventListener('hashchange',onHash);
    return()=>removeEventListener('hashchange',onHash);
  },[]);
  const city=cities.find(c=>c.id===selected)!;
  const chosen=cities.filter(c=>compare.includes(c.id));
  const seriesA=useMemo(()=>projectionSeries(chosen,a,year),[chosen,a,year]);
  const seriesB=useMemo(()=>projectionSeries(chosen,b,year),[chosen,b,year]);
  const finalA=seriesA.at(-1)?.value??0,finalB=seriesB.at(-1)?.value??0;
  function exportData(){downloadFile('数瞰-合成样例.csv',csvText([[datasetNotice],['虚构城市','合成基期','样例GDP','样例人口','样例增速'],...cities.map(c=>[c.name,c.dataYear,c.gdp,c.population,c.growth])]),'text/csv;charset=utf-8');setDownloaded(true);}
  return <>
    <div className="demo-boundary" role="note">合成样例，非原比赛真实场景 <span>· 无真实定位、天气或模型数据</span></div>
    <header><a className="brand" href="#/overview"><b>数瞰<span>OPEN LAB</span></b></a><nav aria-label="主要导航">{pages.map(([id,label])=><a key={id} href={`#/${id}`} aria-current={page===id?'page':undefined}>{label}</a>)}</nav><a className="repo" href="https://github.com/yangwei251003/shukan-city-explorer" target="_blank" rel="noreferrer">GitHub ↗</a></header>
    <main>{recovered&&<p role="status" className="download-status">原链接指向的页面不存在，已回到探索样例。可使用浏览器后退返回上一页。</p>}<section className="title-row"><div><p className="eyebrow">SHUKAN · OPEN SOURCE EXPLORER</p><h1>{page==='overview'?<>从一组样例，<em>看懂城市比较。</em></>:pages.find(([id])=>id===page)?.[1]}</h1><p className="intro">{page==='overview'?'完整应用源码与可独立运行的离线演示。虚构数据、透明公式、可复现交互。':datasetNotice}</p></div><button className="outline" onClick={exportData}>导出样例 CSV ↓</button></section>
    {downloaded&&<p role="status" className="download-status">已导出合成样例，文件含非真实数据说明。</p>}
    {page==='overview'&&<><section className="summary-grid"><article><small>虚构样例城市</small><strong>03 <span>座</span></strong><p>无真实地理对应</p></article><article><small>合成指标总量</small><strong>{number(sumGDP(cities))}<span> 演示亿元</span></strong><p>原项目求和函数实算</p></article><article><small>可重复的空间布局</small><strong>36 <span>栋 / 城</span></strong><p>由固定种子生成</p></article></section><section className="explore-grid"><div className="panel map-panel"><div className="panel-heading"><div><small>SCHEMATIC ATLAS</small><h2>三个样例，一种探索方式</h2></div><span className="badge">抽象布局 · 非地图</span></div><div className="synthetic-atlas"><div className="atlas-rings"/>{cities.map((c,i)=><button key={c.id} className={`atlas-point point-${i} ${c.id===selected?'selected':''}`} style={{'--tone':c.color} as React.CSSProperties} aria-pressed={selected===c.id} onClick={()=>setSelected(c.id)}><i/><b>{c.name}</b><span>{c.tag}</span></button>)}<small>不使用经纬度或真实边界</small></div></div><aside className="panel city-detail"><small>FICTIONAL CITY / {city.en.toUpperCase()}</small><h2>{city.name}</h2><p>{city.description}</p><dl><div><dt>样例 GDP</dt><dd>{number(city.gdp)} <small>演示亿元</small></dd></div><div><dt>样例人口</dt><dd>{city.population} <small>演示万人</small></dd></div><div><dt>样例增速</dt><dd>{city.growth}%</dd></div></dl><div className="industry-bar" aria-label="合成产业结构">{city.industries.map((v,i)=><span key={i} style={{width:`${v/city.gdp*100}%`}}/>)}</div><p className="muted">产业份额由三项样例数值除以总量计算。</p><a className="primary" href="#/models">查看合成街区 ↗</a></aside></section><section className="panel"><div className="panel-heading"><h2>同一口径，观察不同</h2><label>指标 <select aria-label="比较指标" value={metric} onChange={e=>setMetric(e.target.value as typeof metric)}><option value="gdp">样例 GDP</option><option value="population">样例人口</option><option value="industry">第二产业占比</option></select></label></div>{[...cities].sort((a,b)=>(metricValue(b,metric)??0)-(metricValue(a,metric)??0)).map(c=><div className="ranking-row" key={c.id}><span>{c.name}</span><div><i style={{width:`${(metricValue(c,metric)??0)/Math.max(...cities.map(c=>metricValue(c,metric)??0))*100}%`,background:c.color}}/></div><strong>{number(metricValue(c,metric)??0,1)}</strong></div>)}</section></>}
    {(page==='compare'||page==='scenario')&&<><section className="panel selection"><h2>选择样例城市</h2>{cities.map(c=><label key={c.id}><input type="checkbox" checked={compare.includes(c.id)} onChange={()=>setCompare(ids=>ids.includes(c.id)?ids.filter(id=>id!==c.id):[...ids,c.id])}/>{c.name}</label>)}</section>{!chosen.length?<p role="status" className="panel">请选择至少一座样例城市以开始计算。</p>:page==='compare'?<section className="panel table-wrap"><h2>样例指标对照</h2><table><thead><tr><th>虚构城市</th><th>GDP（演示亿元）</th><th>人口（演示万人）</th><th>第二产业占比</th><th>人均指标（演示元）</th></tr></thead><tbody>{chosen.map(c=><tr key={c.id}><th>{c.name}</th><td>{number(c.gdp)}</td><td>{c.population}</td><td>{number(metricValue(c,'industry')??0,1)}%</td><td>{number(metricValue(c,'gdpPerCapita')??0)}</td></tr>)}</tbody></table><p className="muted">人均指标使用原函数：样例 GDP ÷ 样例人口 × 10,000；不是任何真实城市的统计结论。</p></section>:<section className="panel scenario"><div className="controls"><h2>给增长一个明确假设</h2>
    <p id="gap">B − A · 增速 {(b-a).toFixed(1)} 个百分点 · 目标年合成值差 {number(finalB-finalA,2)}</p>
    <button id="share" onClick={share}>复制两组假设</button>
    {link==='已复制'?<span role="status">已复制</span>:link?<input style={{width:'100%'}} readOnly aria-label="手动复制情景链接" onFocus={e=>e.target.select()} value={link}/>:null}<label>情景 A：{a.toFixed(1)} 个百分点<input aria-label="情景 A 增速调整" type="range" min="-3" max="5" step="0.5" value={a} onChange={e=>setA(Number(e.target.value))}/></label><label>情景 B：{b.toFixed(1)} 个百分点<input aria-label="情景 B 增速调整" type="range" min="-3" max="5" step="0.5" value={b} onChange={e=>setB(Number(e.target.value))}/></label><label>目标年份<select aria-label="目标年份" value={year} onChange={e=>setYear(Number(e.target.value))}>{[2026,2027,2028,2029,2030].map(y=><option key={y}>{y}</option>)}</select></label><p className="muted">分别对各城复利计算后求和，不使用未加权平均增速。假设从合成基期 2025 起生效。</p></div><div><div className="scenario-results"><article><small>情景 A · {year}</small><strong data-testid="scenario-a">{number(finalA,2)}</strong></article><article><small>情景 B · {year}</small><strong data-testid="scenario-b">{number(finalB,2)}</strong></article></div><svg className="scenario-chart" viewBox="0 0 600 300" role="img" aria-label="合成样例的两种复利推演路径"><path d="M30 20V270H580" fill="none" stroke="#55706a"/>{[seriesA,seriesB].map((series,j)=><polyline key={j} points={series.map((p,i)=>`${30+i/(series.length-1)*540},${270-p.value/Math.max(...seriesA.map(s=>s.value),...seriesB.map(s=>s.value))*230}`).join(' ')} stroke={j?'#80b5ff':'#76e1c2'} fill="none" strokeWidth="3"/>)}</svg><p className="muted">公式：Σ 基期样例指标 × (1 + 单城假设年增速)^(目标年 − 基期年)。合成假设，不是官方预测。</p></div></section>}</>}
    {page==='models'&&<section className="panel"><div className="panel-heading"><div><small>PROCEDURAL CITY BLOCKS</small><h2>合成街区 · {city.name}</h2></div><select aria-label="合成街区城市" value={selected} onChange={e=>setSelected(e.target.value)}>{cities.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div><CityBlocks seed={city.seed} color={city.color}/><p className="muted">拖动旋转，滚轮缩放。36 栋建筑由固定种子生成，不使用卫星影像、第三方城市模型或真实建筑高度。WebGL 不可用时仍可使用数据页面。</p></section>}
    {page==='sources'&&<section className="panel source-copy"><h2>代码完整，素材边界清楚</h2>
    <details id="coverage"><summary>模块与数据许可清单</summary>
    <p>可运行 · 城市比较、GDP 推演、CSV 输出使用 demo/data.mjs 三城合成夹具与原指标函数。街区为 CityBlocks 生成几何，均按仓库 MIT 许可。</p>
    <p>仅保留代码 · 原版地图、实景模型、实况天气和问答依赖各自数据或服务。合成样例未验证这些接口。</p>
    <a href="https://github.com/yangwei251003/shukan-city-explorer/blob/main/ASSET_LICENSES.md">核对原始授权边界</a></details><p>仓库保留原项目前端、服务端、处理脚本和测试源码。本在线入口是另行制作的受控合成演示，复用原项目指标与推演函数。</p><h3>本演示提供</h3><p>三个虚构城市、可比较指标、逐城复利推演、CSV 导出，以及程序化建筑。没有真实天气和外部 AI 请求，也不会读取设备位置。</p><h3>本演示未捆绑</h3><p>原比赛摄影模型、高德网格、Esri 卫星影像、全国及省市地图原件、政府文档截图、比赛影片、私人资料与账号配置。原素材授权用于作品和参赛，不能直接推定独立开源再分发权。</p><h3>自行恢复原应用</h3><p>源码、接口与恢复前置条件见 GitHub README。原数据或模型应由使用者自行取得相应权利；合成演示不代表原比赛真实场景效果，也不等于原工程全量备份。</p><a className="primary" href="https://github.com/yangwei251003/shukan-city-explorer" target="_blank" rel="noreferrer">阅读源码与运行说明 ↗</a></section>}
    </main><footer><span>数瞰 · OPEN LAB / 合成演示</span><span>自有代码 MIT · 第三方依赖保留原许可</span></footer>
  </>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
