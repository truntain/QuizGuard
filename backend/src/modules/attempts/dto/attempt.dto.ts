import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  Min,
  ValidateNested,
} from 'class-validator';

export class SaveAnswerDto {
  @IsInt()
  @Min(1)
  questionId: number;

  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  selectedOptions: number[];
}

export class BulkSaveAnswersDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SaveAnswerDto)
  answers: SaveAnswerDto[];
}

export class SubmitAttemptDto {
  @IsOptional()
  @IsIn(['manual', 'timeout'])
  reason?: 'manual' | 'timeout';
}
