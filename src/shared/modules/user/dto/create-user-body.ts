import {IsEmail, IsIn, IsOptional, IsString, IsUrl, Length, Matches} from 'class-validator';

export class CreateUserBody {
  @IsString()
  @Length(1, 15)
  public name!: string;

  @IsEmail()
  public email!: string;

  @IsString()
  @Length(6, 12)
  public password!: string;

  @IsIn(['regular', 'pro'])
  public userType!: 'regular' | 'pro';

  @IsOptional()
  @IsUrl({}, { message: 'Некорректный URL' })
  @Matches(/\.(jpg|png)(\?.*)?$/i, { message: 'Допустимы только jpg и png' })
  public avatar?: string;
}
