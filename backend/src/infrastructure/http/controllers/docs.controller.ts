import { Controller, Get, Header, Req } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import {
  buildPostmanCollection,
  PostmanCollection,
} from '@infrastructure/http/docs/postman-collection';

@ApiTags('docs')
@Controller('docs')
export class DocsController {
  @Get('postman')
  @Header('Content-Type', 'application/json; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="payflow-checkout.postman_collection.json"')
  @ApiOperation({ summary: 'Descargar colección Postman v2.1 con URL base preconfigurada' })
  @ApiResponse({ status: 200, description: 'Colección Postman v2.1 en formato JSON' })
  downloadPostmanCollection(@Req() req: Request): PostmanCollection {
    const forwardedProto = req.headers['x-forwarded-proto'];
    const protocol =
      typeof forwardedProto === 'string' && forwardedProto.length > 0
        ? forwardedProto.split(',')[0].trim()
        : req.protocol || 'https';
    const host = req.get('host');
    const baseUrl = host ? `${protocol}://${host}` : 'https://payflow-api-tau.vercel.app';
    return buildPostmanCollection(baseUrl);
  }
}
