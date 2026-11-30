const websocket = require('ws');

const wss = new websocket.Server({host: '0.0.0.0',
    port: 8080});

console.log('Websocket server is running on ws://localhost:8080');

wss.on('connection', (ws:any)=>{
    console.log('New client connected');
    ws.send('Welcome to websocket server');
    ws.on('message', (message:String)=>{
        console.log(`Received message: ${message}`);
        ws.send(`Server received: ${message}`);
    });
    ws.on('close', ()=>{
        console.log('Client disconnected');
    })
})