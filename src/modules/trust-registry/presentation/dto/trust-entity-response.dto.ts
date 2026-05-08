import { ApiProperty } from '@nestjs/swagger';

export class TrustEntityResponseDto {
  @ApiProperty({ example: '0x1234567890123456789012345678901234567890' })
  address: string;

  @ApiProperty({ example: 'did:lac:main:0x1234567890123456789012345678901234567890' })
  did: string;

  @ApiProperty({ example: '0xabc123' })
  hash: string;

  @ApiProperty({ example: '1767225600' })
  expires: string;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z', nullable: true })
  expiresAt: string | null;

  @ApiProperty({ example: 1 })
  status: number;

  @ApiProperty({ example: 'ACTIVE' })
  statusLabel: string;

  @ApiProperty({ example: true })
  exists: boolean;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty({ example: false })
  isRevoked: boolean;

  @ApiProperty({ example: false })
  isExpired: boolean;

  @ApiProperty({ example: true })
  isTrusted: boolean;
}
