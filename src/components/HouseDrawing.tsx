// Drawn from the paired gables, shutters and lanterns at the front of the house.
export default function HouseDrawing() {
  return <svg className="house-drawing" viewBox="0 0 224 105" fill="none" aria-hidden="true"
    stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <g id="teak-window">
        <path d="M0 0h16v18H0zM2 2h12v14H2zM8 2v14M2 9h12M-2 19h20"/>
        <path strokeWidth=".65" d="M4 2v14m2-14v14m4-14v14m2-14v14"/>
      </g>
      <g id="paper-lamp">
        <path d="M0 0v6m-4 4 4-4 4 4v5l-4 3-4-3zM-4 10h8m-8 5h8M-2 18v10m2-10v12m2-12v9"/>
      </g>
      <g id="leaves">
        <path d="M0 0Q1-19-11-30Q-11-12 0-8M0-2Q-3-27 12-32Q13-23 1-11M1-2Q6-16 16-14Q12-5 1-2M-1-2Q-9-18-17-15Q-12-5-1-2M0-4Q-11-37 2-43Q7-37 4-29"/>
      </g>
    </defs>
    <path d="M9 96h204M27 100h61m7 0h27m16 0h41M31 44 84 5l50 38 32-23 36 28-4 2-32-24-32 23L84 11 34 48Z"/>
    <path d="M44 42v25h82V43M136 48v20h54V45M47 68v27h4V68m19 0v28h4V68m29 0v28h4V68m15 0v27h4V68m11 0v27h4V68m29 0v27h4V68m12 0v27h4V68M45 71h144M48 39l36-25 39 28M42 65h86m7 0h57M47 45h77M51 39h66M56 35h55M63 30h41M70 25h27M76 21h15M145 44h39m-33-5h27m-20-5h13"/>
    <path strokeWidth=".7" d="M45 49h80M45 53h80M45 57h80M45 61h80M137 49h52m-52 4h52m-52 4h52m-52 4h52M84 14v21M58 74v19m3-19v19m3-19v19m48-19v19m3-19v19m32-19v19m4-19v19m4-19v19m4-19v19m4-19v19"/>
    <g fill="var(--paper)">
      <use href="#teak-window" x="56" y="42"/><use href="#teak-window" x="96" y="42"/>
      <use href="#teak-window" x="153" y="43"/>
      <path d="M75 62h26v8H75zM79 66h3m3 0h3m3 0h2m2 0h2"/>
      <use href="#paper-lamp" x="115" y="36"/><use href="#paper-lamp" x="144" y="41"/>
      <use href="#leaves" x="35" y="96"/><use href="#leaves" x="197" y="96"/>
    </g>
    <path d="M76 87h24v3H76zM79 90v5m18-5v5m-17-8v-8h6v8m4-1v-7h6v7M84 5V2m82 18v-3"/>
  </svg>;
}
