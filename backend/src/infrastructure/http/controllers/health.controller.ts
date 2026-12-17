import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Verificación de estado del servicio' })
  check() {
    return { status: 'ok', service: 'payflow-backend' };
  }
}
