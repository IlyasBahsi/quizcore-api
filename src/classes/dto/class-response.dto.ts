import { ApiProperty } from '@nestjs/swagger';
import type { ClassView } from '../class.types.js';

export class ClassResponseDto {
  @ApiProperty({ example: '65f1a4c92692d8d85c5b7a10' })
  id!: string;

  @ApiProperty({ example: 'Algebra Foundations' })
  title!: string;

  @ApiProperty({ example: 'A weekly class covering core algebra concepts.' })
  description!: string;

  @ApiProperty({ example: '65f1a4c92692d8d85c5b7a11' })
  trainerId!: string;

  @ApiProperty({ type: [String], example: [] })
  learnerIds!: string[];

  static fromClass(classView: ClassView): ClassResponseDto {
    return Object.assign(new ClassResponseDto(), classView);
  }
}
