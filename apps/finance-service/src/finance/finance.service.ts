import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { HttpService } from "@nestjs/axios";
import { ConfigService } from "@nestjs/config";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { firstValueFrom } from "rxjs";
import { CreateFinanceEntryDto } from "./dto/create-finance-entry.dto";
import { UpdateFinanceEntryDto } from "./dto/update-finance-entry.dto";
import {
  FinanceDirection,
  FinanceEntry,
} from "./entities/finance-entry.entity";

@Injectable()
export class FinanceService {
  constructor(
    @InjectRepository(FinanceEntry)
    private readonly financeRepository: Repository<FinanceEntry>,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  findAll() {
    return this.financeRepository.find({ order: { createdAt: "DESC" } });
  }

  async findOne(id: number) {
    const entry = await this.financeRepository.findOneBy({ id });
    if (!entry) throw new NotFoundException("Finance entry not found");
    return entry;
  }

  async findClients(): Promise<unknown> {
    return this.requestClientsService("/clients");
  }

  async create(dto: CreateFinanceEntryDto) {
    await this.ensureClientExists(dto.clientId);
    return this.financeRepository.save(this.financeRepository.create(dto));
  }

  async update(id: number, dto: UpdateFinanceEntryDto) {
    const entry = await this.findOne(id);
    if (dto.clientId !== undefined && dto.clientId !== entry.clientId) {
      await this.ensureClientExists(dto.clientId);
    }
    Object.assign(entry, dto);
    return this.financeRepository.save(entry);
  }

  async remove(id: number) {
    const entry = await this.findOne(id);
    await this.financeRepository.remove(entry);
    return { message: "Finance entry deleted successfully" };
  }

  async getClientBalance(clientId: number) {
    await this.ensureClientExists(clientId);
    const totals = await this.financeRepository
      .createQueryBuilder("entry")
      .select("entry.direction", "direction")
      .addSelect("COALESCE(SUM(entry.amount), 0)", "amount")
      .where("entry.clientId = :clientId", { clientId })
      .groupBy("entry.direction")
      .getRawMany<{ direction: FinanceDirection; amount: string }>();

    const clientOwesUs = Number(
      totals.find((item) => item.direction === FinanceDirection.CLIENT_OWES_US)
        ?.amount ?? 0,
    );
    const weOweClient = Number(
      totals.find((item) => item.direction === FinanceDirection.WE_OWE_CLIENT)
        ?.amount ?? 0,
    );

    return {
      clientId,
      clientOwesUs,
      weOweClient,
      netBalance: clientOwesUs - weOweClient,
    };
  }

  private async ensureClientExists(clientId: number) {
    await this.requestClientsService(`/clients/${clientId}`);
  }

  private async requestClientsService(path: string): Promise<unknown> {
    const baseUrl = this.configService.get<string>(
      "CLIENTS_SERVICE_URL",
      "http://localhost:3011",
    );

    try {
      const response = await firstValueFrom(
        this.httpService.get(`${baseUrl}${path}`, {
          validateStatus: () => true,
        }),
      );
      if (response.status >= 200 && response.status < 300) {
        return response.data as unknown;
      }
      if (response.status === 404) {
        throw new NotFoundException("Client not found");
      }
      throw new BadRequestException("Clients service request failed");
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadGatewayException("Clients service unavailable");
    }
  }
}
