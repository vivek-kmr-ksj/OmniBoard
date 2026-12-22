export function smsSender(env=process.env){
 const {TWILIO_ACCOUNT_SID:sid,TWILIO_AUTH_TOKEN:secret,TWILIO_MESSAGING_SERVICE_SID:service}=env;
 if(env.EMBARKO_PREVIEW||!/^AC[a-f0-9]{32}$/i.test(sid||'')||!secret||!/^MG[a-f0-9]{32}$/i.test(service||''))return null;
 return async(phone,code)=>{
  const response=await fetch('https://api.twilio.com/2010-04-01/Accounts/'+sid+'/Messages.json',{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
   headers:{Authorization:'Basic '+Buffer.from(sid+':'+secret).toString('base64')},
   body:new URLSearchParams({To:phone,MessagingServiceSid:service,Body:'Your OmniBoard mobile verification code is '+code+'. It expires in 10 minutes.'})
  });
  if(!response.ok)throw Error('SMS delivery failed.');
 };
}
