import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
} from '@nestjs/common';
import { ShareService } from './share.service';

@Controller('share')
export class ShareController {
  constructor(private readonly shareService: ShareService) {}

  @Post('snapshot')
  async createSnapshot(@Body() body: { wallet?: string }) {
    if (!body?.wallet?.trim()) {
      throw new BadRequestException('wallet is required');
    }
    return this.shareService.createSnapshot(body.wallet.trim());
  }

  @Get('snapshot/:id')
  async getSnapshot(@Param('id') id: string) {
    return this.shareService.getSnapshot(id);
  }
}
