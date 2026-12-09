import {IsEmail, IsNotEmpty, IsString} from 'class-validator';

export class LoginUserBodyDto {
  @IsEmail()
  public email!: string;

  @IsString()
  @IsNotEmpty()
  public password!: string;
}
