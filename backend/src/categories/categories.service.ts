import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './category.entity';
import { CategoryKind } from '../common/enums';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly repo: Repository<Category>,
  ) {}

  create(dto: CreateCategoryDto): Promise<Category> {
    const category = this.repo.create({
      name: dto.name,
      kind: dto.kind,
      color: dto.color ?? null,
    });
    return this.repo.save(category);
  }

  findAll(kind?: CategoryKind): Promise<Category[]> {
    return this.repo.find({
      where: kind ? { kind } : {},
      order: { name: 'ASC' },
    });
  }

  async update(id: string, dto: UpdateCategoryDto): Promise<Category> {
    const category = await this.repo.findOne({ where: { id } });
    if (!category) throw new NotFoundException(`Categorie ${id} niet gevonden`);
    Object.assign(category, dto);
    return this.repo.save(category);
  }
}
