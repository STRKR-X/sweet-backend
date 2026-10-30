import { Module } from "@nestjs/common";
import { HttpModule } from "@nestjs/axios";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FinanceController } from "./finance.controller";
import { FinanceService } from "./finance.service";
import { FinanceEntry } from "./entities/finance-entry.entity";

@Module({
  imports: [HttpModule, TypeOrmModule.forFeature([FinanceEntry])],
  controllers: [FinanceController],
  providers: [FinanceService],
})
export class FinanceModule {}
