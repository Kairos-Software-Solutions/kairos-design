/**
 * Real Chrome, driven over its own debugging socket.
 *
 * No library: an app that installs kairos-design installs no browser tool, and
 * the picture test has to run in all of them. Node 22 has the WebSocket.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PLACES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);

export async function openChrome() {
  if (typeof WebSocket === 'undefined') throw new Error('Node 22 or newer is needed.');
  const program = PLACES.find((path) => existsSync(path));
  if (!program) throw new Error('Google Chrome was not found. Set CHROME_PATH to it.');
  const profile = mkdtempSync(join(tmpdir(), 'kairos-look-'));
  const child = spawn(
    program,
    ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars',
      // Several pages are measured at once, and a page Chrome thinks is hidden stops drawing.
      '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-background-timer-throttling', 'about:blank'],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );
  const address = await new Promise((resolve, reject) => {
    let said = '';
    const late = setTimeout(() => reject(new Error('Chrome did not start in 20 seconds.')), 20_000);
    child.stderr.on('data', (chunk) => {
      said += chunk;
      const found = said.match(/ws:\/\/\S+/);
      if (found) {
        clearTimeout(late);
        resolve(found[0]);
      }
    });
    child.on('exit', () => reject(new Error(`Chrome stopped: ${said.slice(-300)}`)));
  });

  const socket = new WebSocket(address);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(new Error('Could not talk to Chrome.'));
  });
  let last = 0;
  const waiting = new Map();
  const listeners = new Set();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    const wait = waiting.get(message.id);
    if (wait) {
      waiting.delete(message.id);
      if (message.error) wait.reject(new Error(message.error.message));
      else wait.resolve(message.result);
    } else for (const listener of listeners) listener(message);
  };
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      last += 1;
      const id = last;
      const late = setTimeout(() => {
        waiting.delete(id);
        reject(new Error(`Chrome didn't answer ${method} in 30 seconds.`));
      }, 30_000);
      waiting.set(id, { resolve: (value) => { clearTimeout(late); resolve(value); }, reject: (error) => { clearTimeout(late); reject(error); } });
      socket.send(JSON.stringify({ id: last, method, params, sessionId }));
    });

  return {
    /** A page of its own, sharing nothing with the others. */
    async page() {
      const { browserContextId } = await send('Target.createBrowserContext');
      const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId, newWindow: true });
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      const tell = (method, params) => send(method, params, sessionId);
      await tell('Page.enable');
      await tell('Network.enable');
      await tell('Emulation.setFocusEmulationEnabled', { enabled: true });
      const run = async (code) => {
        const { result, exceptionDetails } = await tell('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true });
        if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
        return result.value;
      };
      return {
        tell,
        run,
        /** Opens an address and waits for it to load. Returns the status the server gave. */
        async open(url) {
          let status = 0;
          let loaded;
          const load = new Promise((resolve) => { loaded = resolve; });
          const listener = (message) => {
            if (message.sessionId !== sessionId) return;
            if (message.method === 'Network.responseReceived' && message.params.type === 'Document') status = message.params.response.status;
            if (message.method === 'Page.loadEventFired') loaded();
          };
          listeners.add(listener);
          const { errorText } = await tell('Page.navigate', { url });
          if (errorText) throw new Error(`${url} did not open: ${errorText}`);
          await Promise.race([load, new Promise((resolve) => { setTimeout(resolve, 20_000).unref(); })]);
          listeners.delete(listener);
          return status;
        },
        close: () => send('Target.disposeBrowserContext', { browserContextId }),
      };
    },
    async close() {
      const gone = new Promise((resolve) => child.once('exit', resolve));
      send('Browser.close').catch(() => {});
      const slow = setTimeout(() => child.kill('SIGKILL'), 3000);
      await gone;
      clearTimeout(slow);
      socket.close();
      rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}
