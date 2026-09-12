const express = require('express');
const session = require('express-session');
const app = express();
const crypto = require('crypto');
const cors = require('cors');
const url = require('url');
const googleHandler = require('./googleHandler');
const { google } = require('googleapis');
const cron = require('node-cron');
const whatsappHandler = require('./whatsappHandler');
const {exec} = require('child_process');
const os = require('os');
const port = 5000;
// Generate a secure random state value.
const secret = crypto.randomBytes(32).toString('hex');

//Server settings
app.use(session({
  secret : secret,
  resave : true,
  saveUninitialized : false,
}));
app.use(cors());
app.use(express.json());

const run = async () => {
  try{
  if(await googleHandler.refresh()){
    let today = new Date();
    let tomorrow = new Date(today);
    tomorrow.setDate(today.getDate()+1);
    let start = new Date(tomorrow);
    start.setHours(7,0,0);
    let end = new Date(tomorrow);
    end.setHours(22,0,0);
    let result = await googleHandler.appointments(start,end);
    whatsappHandler.send(result);
  }else{    
    const url = "http://localhost:5000/login";
    const command = os.platform() === 'win32' ? `start ${url}` : `open ${url}`;
    exec(command);
  }
}catch(err){
  console.log(err);
}
}

run();

//create cronjob for daily scouting of appointments and send messages
cron.schedule('0 9 * * *', async () => {
  if(await googleHandler.refresh()){
    let today = new Date();
    let tomorrow = new Date(today);
    tomorrow.setDate(today.getDate()+1);
    let start = new Date(tomorrow);
    start.setHours(7,0,0);
    let end = new Date(tomorrow);
    end.setHours(22,0,0);
    let result = await googleHandler.appointments(start,end);
    whatsappHandler.send(result);
  }else{    
    await open('http://localhost:5000/login');
  }
})

//Google Login endpoints
app.get('/revoke',async (req, res)=>{
  if(await googleHandler.revoke()){
    res.end('revoked');
  }else{
    res.end('error');
  }
});

app.get('/login', (req, res) => {
  req.session.secret = secret;
  req.session.state = secret;
  res.redirect(googleHandler.authorizationUrl(secret));
});

app.get('/oauth2callback', async (req, res) => {
  let q = url.parse(req.url, true).query;
  let flag = await googleHandler.callback(q,req.session.state);
  if(flag){
    if(req.session.redirect_from){
      res.redirect(req.session.redirect_from);
    }else{
      res.end('Logged in succesfully');
    }
  }else{
    res.redirect('/login');
  }
});

//API endpoints

app.post('/api/appointments', async (req, res) => {
  if(await googleHandler.refresh()){
    let start = req.body.start;
    let end = req.body.end;
    let result = await googleHandler.appointments(new Date(start),new Date(end));
    res.send(JSON.stringify(result));
  }else{
    req.session.secret = secret;
    req.session.redirect_from = req.url;
    res.redirect('/login');
  }
});

app.post('/api/add', async (req, res) => {
  if(await googleHandler.refresh()){
    console.log(req.body);
    let result = await googleHandler.newAppointment(req.body);
    res.send(JSON.stringify(result));
  }else{
    req.session.secret = secret;
    req.session.redirect_from = req.url;
    res.redirect('/login');
  }
});

app.post('/api/update', async (req, res) => {
  if(await googleHandler.refresh()){
    console.log(req.body);
    let result = await googleHandler.updateAppointment(req.body);
    res.send(JSON.stringify(result));
  }else{
    req.session.secret = secret;
    req.session.redirect_from = req.url;
    res.redirect('/login');
  }
});

app.post('/api/delete', async (req, res) => {
  if(await googleHandler.refresh()){
    console.log(req.body.id);
    let result = await googleHandler.deleteAppointment(req.body.id);
    res.send(JSON.stringify(result));
  }else{
    req.session.secret = secret;
    req.session.redirect_from = req.url;
    res.redirect('/login');
  }
});

//Server initialization

app.listen(port,()=>{
  console.log('server started on port: ',port)
});