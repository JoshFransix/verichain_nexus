import { Controller, Get, NotFoundException, Param, ParseIntPipe, Query } from '@nestjs/common';
import type { AgentDetailDto, AgentDto, Page } from '@verichain-nexus/types';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { listAgentsQuerySchema, type ListAgentsQuery } from './agents.query';
import { AgentsService } from './agents.service';

@Controller('agents')
export class AgentsController {
  constructor(private readonly agents: AgentsService) {}

  @Get()
  list(@Query(new ZodValidationPipe(listAgentsQuerySchema)) query: ListAgentsQuery): Promise<Page<AgentDto>> {
    return this.agents.list(query);
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number): Promise<AgentDetailDto> {
    const agent = await this.agents.findById(id);
    if (!agent) throw new NotFoundException(`Agent ${id} has not been indexed`);
    return agent;
  }
}
