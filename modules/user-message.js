export function userMessage(error){
 const message=error.message;
 return message==='Solo TEST'?'Solo se permiten datos de la sesión local.':
  message.replace(/\s+TEST\b/g,'').replace(/\bTEST\s+/g,'');
}
