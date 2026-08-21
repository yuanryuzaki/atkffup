import { spawn } from 'child_process'

const child = spawn('npx', ['next', 'dev', '-p', '3000'], {
  detached: true,
  stdio: ['ignore', 'append', 'append'],
  cwd: '/home/z/my-project',
  env: { ...process.env },
})

// Redirect stdout/stderr to dev.log
const log = Bun.file('/home/z/my-project/dev.log')

child.unref()
console.log(`Server started with PID ${child.pid}`)
