import nodemailer from 'nodemailer';

export const previewRecipient='vivekkumar20456@gmail.com';
export const validMailAddress=email=>typeof email==='string'&&email.length<=254&&
 /^[a-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i.test(email);
const sender='omniboardd@gmail.com';

export function makeMailer({preview=false}={},env=process.env){
 const password=env.GMAIL_APP_PASSWORD?.replace(/\s/g,'');
 if(!password)return null;
 const transport=nodemailer.createTransport({
  host:'smtp.gmail.com',port:465,secure:true,auth:{user:sender,pass:password},
  connectionTimeout:8000,greetingTimeout:8000,socketTimeout:10000,
  disableFileAccess:true,disableUrlAccess:true
 });
 return async(email,subject,text)=>{
  if(!validMailAddress(email)||(preview&&email!==previewRecipient))throw Error('Mail recipient is not allowed.');
  const result=await transport.sendMail({
   from:{address:sender},to:{address:email},envelope:{from:sender,to:[email]},subject,text
  });
  if(!result.accepted.includes(email))throw Error('Gmail did not accept OmniBoard mail.');
 };
}
