// The picture people see when the link is shared on WhatsApp or Facebook. Needs the server running.
import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto('http://localhost:4210/'); await p.waitForSelector('#load', { state: 'detached', timeout: 60000 }); await p.addStyleTag({ content: 'header nav,.touch,.hero .go{display:none!important}.hero-t{margin-top:2vh!important}' }); await p.waitForTimeout(800); await p.screenshot({ path: 'public/img/share.jpg', type: 'jpeg', quality: 82 }); await b.close();
