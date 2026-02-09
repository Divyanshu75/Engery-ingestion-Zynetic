import { Controller, Post, Body } from '@nestjs/common';
import { IngestionService } from './ingestion.service';

@Controller('v1/ingest')
export class IngestionController {
  constructor(private readonly ingestionService: IngestionService) {}

  @Post()
  ingest(@Body() payload: any) {
    console.log('Incoming payload:', payload); // 👈 debug line
    return this.ingestionService.ingest(payload); // 👈 THIS WAS THE BUG
  }
}
