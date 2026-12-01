import { Transform } from 'class-transformer';
import { IsUUID, ValidateIf } from 'class-validator';

export class AssignMaterialClassDto {
  @Transform(({ value }) => (value === '' ? null : value))
  @ValidateIf((dto: AssignMaterialClassDto) => dto.classId !== null)
  @IsUUID()
  classId!: string | null;
}
