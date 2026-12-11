import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';

export class CreateClassDto {
  @IsString()
  @IsNotEmpty({ message: 'Tên lớp học không được để trống' })
  @MaxLength(150)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  courseCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  semester?: string;
}

export class UpdateClassDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  courseCode?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  semester?: string | null;
}

export class JoinClassDto {
  @IsString()
  @IsNotEmpty({ message: 'Mã tham gia lớp không được để trống' })
  @Length(4, 20, { message: 'Mã tham gia lớp phải từ 4 đến 20 ký tự' })
  joinCode: string;
}
