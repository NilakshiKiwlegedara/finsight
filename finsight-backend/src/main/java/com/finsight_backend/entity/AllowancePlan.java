package com.finsight_backend.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Table(name="allowance_plans")
public class AllowancePlan {
    public enum Source { MONTH, ALL_TIME, CUSTOM }
    @Enumerated(EnumType.STRING) @Column(length=16) public Source balanceSource;
    @Column(precision=12, scale=2) public BigDecimal customBalance;
    @JsonIgnore @Id public Long userId;
    @Column(name="next_date", nullable=false) public LocalDate next;
    @Column(precision=12, scale=2, nullable=false) public BigDecimal bills;
    @Column(precision=12, scale=2, nullable=false) public BigDecimal savings;
    @Column(precision=12, scale=2, nullable=false) public BigDecimal target;
    @Column(length=60, nullable=false) public String goal;
}
