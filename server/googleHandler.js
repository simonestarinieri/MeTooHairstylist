const {google} = require('googleapis');
/**
 * To use OAuth2 authentication, we need access to a CLIENT_ID, CLIENT_SECRET, AND REDIRECT_URI
 * from the client_secret.json file. To get these credentials for your application, visit
 * https://console.cloud.google.com/apis/credentials.
 */
const fs = require('node:fs/promises');
const credentials = require('./credentials.json');
const { calendar } = require('googleapis/build/src/apis/calendar');
const { formatRFC3339 } = require('date-fns');

const oauth2Client = new google.auth.OAuth2(
  credentials.web.client_id,
  credentials.web.client_secret,
  credentials.web.redirect_uris
);

// Access scopes for two non-Sign-In scopes: full Google Calendar.
const scopes = [
  'https://www.googleapis.com/auth/calendar'
];

function isValid(token){
  console.log(new Date(token.createdAt + token.refresh_token_expires_in * 1000));
  console.log(new Date());
  if(new Date(token.createdAt + token.refresh_token_expires_in * 1000)<= new Date()){
    console.log('invalid');
    return false;
  }
  console.log('valid')
  return true;
}


// Generate a url that asks permissions for the Google Calendar scope
exports.authorizationUrl = (state) => {
    return oauth2Client.generateAuthUrl({
        // 'online' (default) or 'offline' (gets refresh_token)
        access_type: 'offline',
        /** Pass in the scopes array defined above.
            * Alternatively, if only one scope is needed, you can pass a scope URL as a string */
        scope: scopes,
        // Ask for consent prompt to get refresh token
        prompt: 'consent',
        // Enable incremental authorization. Recommended as a best practice.
        include_granted_scopes: true,
        // Include the state parameter to reduce the risk of CSRF attacks.
        state: state
    });
}

exports.callback = async (q,state) => {
    if (q.error) { // An error response e.g. error=access_denied
    console.log('Error:' + q.error);
    return false;
  } else if (q.state !== state) { //check state value
    console.log('State mismatch. Possible CSRF attack');
    return false;
  } else { // Get access and refresh tokens (if access_type is offline)

    let { tokens } = await oauth2Client.getToken(q.code);
    try{
      tokens.createdAt = Date.now();
      // store the refresh_token in your secure persistent database
      await fs.writeFile('tokens.json',JSON.stringify(tokens));
    }catch(err){
      console.error("Error: ",err);
    }
    oauth2Client.setCredentials(tokens);
    return true;
  }
}

//revoke the access token
exports.revoke = async() => {
   try{
    let tokens = JSON.parse(await fs.readFile('tokens.json','utf-8'));
    await oauth2Client.revokeToken(tokens.access_token);
    return true;
  }catch(err){
    console.error(err);
    return false;
  }
}

//refresh access using refresh_token
exports.refresh = async () => {
  try{
    let tokens = JSON.parse(await fs.readFile('tokens.json','utf-8'));
      if(isValid(tokens)){
        await oauth2Client.setCredentials({
          refresh_token : tokens.refresh_token
        });
        return true;
      }else{
        return false;
      }
  }catch(err){
    console.error(err);
    console.log('something bad happened');
    return false;
  }
}


//Google Calendar APIs

exports.appointments = async (start, end) => {
  const calendar = google.calendar('v3');
  let result = await calendar.events.list({
    auth : oauth2Client,
    calendarId: process.env.CALENDAR_ID,
    timeMin : start.toISOString(),
    timeMax: end.toISOString(),
    singleEvents: true,
    orderBy: 'startTime'
  });
  let appointments = result.data?.items ?? [];
  return appointments;
}

exports.newAppointment = async(data) => {
  const calendar = google.calendar('v3');
  let start = new Date(data.startDate+" "+data.startTime);
  let end = new Date(data.startDate+" "+data.endTime);
  console.log("start: ",formatRFC3339(start.toISOString()));
  console.log("end: ",end.toISOString());
  console.log(data.startDate)
  let result = await calendar.events.insert({
    auth: oauth2Client,
    calendarId: process.env.CALENDAR_ID,
    requestBody: {
        "start": {
          "dateTime": formatRFC3339(start.toISOString()),
        },
        "end": {
          "dateTime": formatRFC3339(end.toISOString()),
        },
        "summary": data.summary,
        "description": `{"client":"${data.name}","worker":"${data.worker}","phone":"${data.phone}","type":"${data.type}"}`
    }
  })
  return result;
}

exports.updateAppointment = async(data) => {
  const calendar = google.calendar('v3');
  let start = new Date(data.startDate+" "+data.startTime);
  let end = new Date(data.startDate+" "+data.endTime);
  console.log("start: ",formatRFC3339(start.toISOString()));
  console.log("end: ",end.toISOString());
  console.log(data.startDate)
  let result = await calendar.events.update({
    auth: oauth2Client,
    calendarId: process.env.CALENDAR_ID,
    eventId:data.id,
    requestBody: {
        "start": {
          "dateTime": formatRFC3339(start.toISOString()),
        },
        "end": {
          "dateTime": formatRFC3339(end.toISOString()),
        },
        "summary": data.summary,
        "description": `{"client":"${data.name}","worker":"${data.worker}","phone":"${data.phone}","type":"${data.type}"}`
    }
  })
  return result;
}

exports.deleteAppointment = async(id) => {
  const calendar = google.calendar('v3');
  const result = await calendar.events.delete({
    auth: oauth2Client,
    calendarId: process.env.CALENDAR_ID,
    eventId: id
  })
  return result;
}