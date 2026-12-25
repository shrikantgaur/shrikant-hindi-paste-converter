const { chromium } = require( 'playwright' );
const OUT = process.env.OUT;
const DEV = "'Kohinoor Devanagari','Devanagari Sangam MN','Noto Sans Devanagari',sans-serif";
const LAT = "-apple-system,'Helvetica Neue',Arial,sans-serif";
const banner = ( w, h ) => `<html><body style="margin:0"><div style="width:${ w }px;height:${ h }px;position:relative;overflow:hidden;background:linear-gradient(120deg,#0b3d6e 0%,#14619e 55%,#e8762b 140%);font-family:${ LAT };color:#fff">
<div style="position:absolute;left:${ w * 0.06 }px;top:${ h * 0.2 }px;width:${ w * 0.42 }px">
 <div style="font-size:${ h * 0.15 }px;font-weight:700;line-height:1.05">Hindi Paste<br>Converter</div>
 <div style="margin-top:${ h * 0.06 }px;font-size:${ h * 0.075 }px;opacity:.92">Kruti Dev → Unicode, on paste</div>
</div>
<div style="position:absolute;right:${ w * 0.05 }px;top:${ h * 0.2 }px;width:${ w * 0.42 }px;height:${ h * 0.6 }px;background:#fff;border-radius:${ h * 0.04 }px;box-shadow:0 ${ h * 0.03 }px ${ h * 0.08 }px rgba(0,0,0,.25);color:#1d2327;display:flex;flex-direction:column;justify-content:center;padding:0 ${ w * 0.03 }px;box-sizing:border-box">
 <div style="font-family:${ LAT };font-size:${ h * 0.075 }px;color:#8c8f94;text-decoration:line-through;text-decoration-color:#d63638">fnYyh esa ckfj'k</div>
 <div style="font-size:${ h * 0.07 }px;color:#e8762b;margin:${ h * 0.02 }px 0">↓</div>
 <div style="font-family:${ DEV };font-size:${ h * 0.11 }px;font-weight:600">दिल्ली में बारिश</div>
</div></div></body></html>`;
const icon = ( s ) => `<html><body style="margin:0"><div style="width:${ s }px;height:${ s }px;background:linear-gradient(135deg,#14619e,#0b3d6e);display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden">
<div style="font-family:${ DEV };font-size:${ s * 0.62 }px;font-weight:700;color:#fff;line-height:1;margin-top:${ s * 0.08 }px">क</div>
<div style="position:absolute;left:${ s * 0.08 }px;top:${ s * 0.07 }px;font-family:${ LAT };font-size:${ s * 0.2 }px;font-weight:700;color:#e8762b">d</div>
</div></body></html>`;
( async () => {
	const b = await chromium.launch();
	const p = await b.newPage();
	for ( const [ name, w, h, html ] of [ [ 'banner-772x250', 772, 250, banner( 772, 250 ) ], [ 'banner-1544x500', 1544, 500, banner( 1544, 500 ) ], [ 'icon-128x128', 128, 128, icon( 128 ) ], [ 'icon-256x256', 256, 256, icon( 256 ) ] ] ) {
		await p.setViewportSize( { width: w, height: h } );
		await p.setContent( html );
		await p.waitForTimeout( 300 );
		await p.screenshot( { path: `${ OUT }/${ name }.png` } );
	}
	await b.close();
} )();
