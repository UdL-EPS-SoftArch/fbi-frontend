Feature: FBI backend sessions

  Scenario: A visitor is asked to log in before opening administration
    Given I use a phone screen
    And I am a visitor
    When I go to "/admin"
    Then I should be on "/login?returnTo=%2Fadmin"
    And I should see "You need an account to continue"

  Scenario: A seeded student cannot open administration
    Given I am logged in as a student
    When I go to "/admin"
    Then I should be on "/forbidden"
    And I should see "Not authorized"

  Scenario: A seeded administrator can open administration
    Given I am logged in as an administrator
    When I go to "/admin"
    Then I should be on "/admin"
    And I should see the heading "Administration"
