const axios = require('axios');

const baseURL = `https://graph.facebook.com/${process.env.WA_BUSINESS_NUMBER_ID}`
const instance = axios.create({
    baseURL:baseURL,
    timeout:1000
});

function fillBody(data) {
    let bodyData = JSON.parse(data.description);
    console.log("inside")
    console.log(data.description);
    let start = new Date(data.start.dateTime);
    console.log(start);
    let body = {
        "messaging_product": "whatsapp",
        "recipient_type": "individual",
        "to": "+39"+bodyData.phone,
        "type": "template",
        "template": {
            "name": "metoohairstylistreminder",
            "language":{
                "code": "it_IT"
            },
            "components":[
                {
                    "type":"header",
                    "parameters":[
                        {
                            "type":"text",
                            "parameter_name":"service",
                            "text":bodyData.type,
                        }
                    ]
                },
                {
                    "type":"body",
                    "parameters":[
                        {
                            "type":"text",
                            "parameter_name":"customer_name",
                            "text":`"${bodyData.client}"`
                        },
                        {
                            "type":"text",
                            "parameter_name":"appointment_date",
                            "text":`"${start.toLocaleDateString("it-IT",{"dateStyle":"long"})}"`
                        },
                        {
                            "type":"text",
                            "parameter_name":"appointment_time",
                            "text":`"${start.toLocaleTimeString("it-IT")}"`
                        }
                    ]
                }
            ]
        }
    }
    return body;
}


exports.send = async (data) => {
    for (let appointment of data){
        try{
            let body = fillBody(appointment);
            console.log(JSON.stringify(body));
            let result = await instance.post("/messages",JSON.stringify(body),{headers:{'Authorization': `Bearer ${process.env.WA_ACCESS_TOKEN}`,'Content-Type': 'application/json'}});
            console.log(result);
        }catch(err){
            console.log(err.response.data);
        }
        }
}