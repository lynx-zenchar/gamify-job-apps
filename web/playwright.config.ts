import {defineConfig} from '@playwright/test'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
export default defineConfig({
 testDir:'./e2e',workers:1,timeout:60000,
 use:{channel:'msedge',baseURL:'http://127.0.0.1:8179'},
 webServer:{command:'..\\.venv\\Scripts\\python.exe -m uvicorn main:app --app-dir ../api --port 8179',url:'http://127.0.0.1:8179/api/v1/state',env:{JVQ_DATA:mkdtempSync(join(tmpdir(),'quest-test-'))}}
})