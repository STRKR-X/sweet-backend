import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from "@nestjs/common";
import { CreateFinanceEntryDto } from "./dto/create-finance-entry.dto";
import { UpdateFinanceEntryDto } from "./dto/update-finance-entry.dto";
import { FinanceService } from "./finance.service";

@Controller("finance")
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @Get("clients")
  findClients() {
    return this.financeService.findClients();
  }

  @Get("clients/:clientId/balance")
  getClientBalance(@Param("clientId", ParseIntPipe) clientId: number) {
    return this.financeService.getClientBalance(clientId);
  }

  @Post()
  create(@Body() dto: CreateFinanceEntryDto) {
    return this.financeService.create(dto);
  }

  @Get()
  findAll() {
    return this.financeService.findAll();
  }

  @Get(":id")
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.financeService.findOne(id);
  }

  @Put(":id")
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateFinanceEntryDto,
  ) {
    return this.financeService.update(id, dto);
  }

  @Delete(":id")
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.financeService.remove(id);
  }
}
