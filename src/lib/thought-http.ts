import 'server-only';
import { ThoughtError } from './thought-service';
export function thoughtFailure(error:unknown){
  if(error instanceof ThoughtError)return Response.json({error:error.message},{status:error.status});
  const invalid=error instanceof SyntaxError || error instanceof Error && error.message==='INVALID_BODY';
  return Response.json({error:invalid?'Revisa el pensamiento e inténtalo de nuevo.':'No pudimos guardar el cambio. Tu texto sigue aquí; puedes reintentar.'},{status:invalid?400:503});
}
